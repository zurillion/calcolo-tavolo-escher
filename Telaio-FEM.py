"""Analisi indicativa del telaio a 18 tratti. Richiede NumPy e SciPy.

Esempi:
  python3 Telaio-FEM.py --forza 500
  python3 Telaio-FEM.py --caso rigid --forza 500 --a-terra
  python3 Telaio-FEM.py --dimensioni 1200 660 390 --lato 40 --parete 2 --passo 18

Misure in mm, forze in N e tensioni in MPa. La forza comprende la lastra.
Questa analisi a piccoli spostamenti non determina una portata sicura.
Travi di Eulero-Bernoulli, torsione di Saint-Venant, nodi rigidi, contatti
verticali unilaterali. Sono esclusi cedimenti locali, instabilità, effetti
geometrici del secondo ordine, resistenza del vetro e delle saldature.
"""

import numpy as np
from scipy.sparse import coo_matrix


def solve(
    P=500,
    ds=25,
    case="line",
    weights=True,
    L=1200,
    W=660,
    H=390,
    b=40,
    t=2,
    d=60,
    verbose=False,
    flush=False,
):
    """Il parametro d è lo sfalsamento fra gli assi. Il piano di appoggio è z = -b/2."""
    if not (
        0 < 2 * t < b < d and min(W - b, L - b, H - b) > 2 * d + b and ds > 0 and P >= 0
    ):
        raise ValueError("Verificare dimensioni, carico, passo e sfalsamento.")
    if case not in ("line", "uniform", "rigid") or (case == "rigid" and P <= 0):
        raise ValueError("Il caso rigid richiede una forza positiva.")
    w, l, h = W - b, L - b, H - b
    V = np.array(
        [
            [0, l, h],
            [0, d, h],
            [w - d, d, h],
            [w - d, l, h],
            [d, l, h],
            [d, l, d],
            [w, l, d],
            [w, l, h - d],
            [w, d, h - d],
            [w, d, 0],
            [w, l - d, 0],
            [d, l - d, 0],
            [d, 0, 0],
            [w - d, 0, 0],
            [w - d, 0, h - d],
            [0, 0, h - d],
            [0, 0, d],
            [0, l, d],
        ],
        float,
    )
    if flush:
        V[[5, 6, 16, 17], 2] = 0
    lens = np.linalg.norm(np.roll(V, -1, 0) - V, axis=1)
    A = 4 * (b - t) * t
    I = (b**4 - (b - 2 * t) ** 4) / 12
    J = (b - t) ** 3 * t
    E = 210000.0
    G = E / 2.6
    mass = lens.sum() * A * 7.85e-6
    nodes = []
    seg = []
    corners = []
    for i, s in enumerate(lens):
        corners.append(len(nodes))
        n = int(np.ceil(s / ds))
        nodes.extend(np.linspace(V[i], V[(i + 1) % 18], n, endpoint=False))
        seg.extend([i] * n)
    X = np.array(nodes)
    N = len(X)
    nr = 3 if case == "rigid" else 0
    nd = 6 * N + nr
    xc, yc = (w - d) / 2, (l + d) / 2
    top = (lens[:4]).sum()
    print0 = lambda *a: print(*a) if verbose else None
    val = []
    ii = []
    jj = []
    F = np.zeros(nd)
    elems = []
    # coefficienti del carico lineare: risultante verticale centrata su (xc,yc)
    R = np.array([[1, (x - xc) / w, (y - yc) / l] for x, y, z in V])
    M = np.zeros((3, 3))
    for i in range(4):
        r = R[i : i + 2]
        M += lens[i] / 6 * r.T @ np.array([[2, 1], [1, 2]]) @ r
    coef = (
        np.linalg.solve(M, [P, 0, 0]) if case == "line" else np.array([P / top, 0, 0])
    )
    for i, p in enumerate(X):
        j = (i + 1) % N
        a = X[j] - p
        s = np.linalg.norm(a)
        a /= s
        u = np.array([0, 0, 1.0]) if abs(a[2]) < 0.5 else np.array([1.0, 0, 0])
        r = np.array([a, u, np.cross(a, u)])
        T = np.kron(np.eye(4), r)
        # Rigidezza locale 12 x 12. Assiale, torsione e flessione nei due piani.
        k = np.zeros((12, 12))
        for m, C in [(0, E * A), (3, G * J)]:
            k[np.ix_([m, m + 6], [m, m + 6])] = C / s * np.array([[1, -1], [-1, 1]])
        for m, g in [(1, s), (2, -s)]:
            idx = [m, 6 - m, m + 6, 12 - m]
            k[np.ix_(idx, idx)] = (
                E
                * I
                / s**3
                * np.array(
                    [
                        [12, 6 * g, -12, 6 * g],
                        [6 * g, 4 * g * g, -6 * g, 2 * g * g],
                        [-12, -6 * g, 12, -6 * g],
                        [6 * g, 2 * g * g, -6 * g, 4 * g * g],
                    ]
                )
            )
        dof = np.r_[6 * i : 6 * i + 6, 6 * j : 6 * j + 6]
        kg = T.T @ k @ T
        val.extend(kg.ravel())
        ii.extend(np.repeat(dof, 12))
        jj.extend(np.tile(dof, 12))
        q0 = q1 = mass * 9.81 / lens.sum() if weights else 0
        if seg[i] < 4 and case != "rigid":
            q0 += coef @ [1, (p[0] - xc) / w, (p[1] - yc) / l]
            q1 += coef @ [1, (X[j, 0] - xc) / w, (X[j, 1] - yc) / l]
        # Forze e momenti nodali equivalenti al carico lineare.
        f = np.zeros(12)
        if abs(a[2]) < 0.5:
            f[[1, 7]] = -s / 20 * np.array([7 * q0 + 3 * q1, 3 * q0 + 7 * q1])
            f[[5, 11]] = s * s / 60 * np.array([-3 * q0 - 2 * q1, 2 * q0 + 3 * q1])
        else:
            f[[0, 6]] = -a[2] * q0 * s / 2
        F[dof] += T.T @ f
        elems.append((dof, T, k, f))
    if nr:
        F[-3] = -P
    K = coo_matrix((val, (ii, jj)), shape=(nd, nd)).tocsr()
    ground = np.where(
        np.isin(seg, [5, 9, 10, 11, 12, 16])
        | np.isin(np.arange(N), np.array(corners)[[6, 13, 17]])
    )[0]
    up = np.where(X[:, 2] == h)[0]
    B = np.zeros((len(ground) + (len(up) if nr else 0), nd))
    for i, m in enumerate(ground):
        B[i, 6 * m + 2] = 1
    if nr:
        for i, m in enumerate(up, len(ground)):
            B[i, 6 * m + 2] = -1
            B[i, -3:] = [1, (X[m, 0] - xc) / w, (X[m, 1] - yc) / l]
    # Tre vincoli eliminano traslazioni nel piano e rotazione attorno alla verticale.
    fix = [6 * corners[9], 6 * corners[9] + 1, 6 * corners[10]]
    free = np.delete(np.arange(nd), fix)
    offset = np.r_[X[ground, 2], np.zeros(len(B) - len(ground))]
    active = offset == 0
    # Condensa le incognite interne. Il problema ridotto contiene solo gli spostamenti di contatto.
    from scipy.sparse.linalg import splu
    from scipy.linalg import solve as lin

    pivot = np.r_[6 * ground + 2, 6 * up + 2 if nr else np.array([], int)]
    rest = np.setdiff1d(free, pivot)
    if nr:
        rest = rest[:-3]
    Q = splu(K[rest, :][:, rest].tocsc())
    Ki = K[pivot, :][:, rest].tocsr()
    k = K[pivot, :][:, pivot].toarray() - Ki @ Q.solve(Ki.T.toarray())
    f = F[pivot] - Ki @ Q.solve(F[rest])
    if nr:
        T = np.zeros((len(pivot), len(pivot) + 3))
        T[:, 0 : len(pivot)] = B[:, pivot]
        T[:, -3:] = B[:, -3:]
        k = T.T @ k @ T
        f = T.T @ f
        f[-3] -= P
    # Metodo dei vincoli attivi. Vietate la compenetrazione e le reazioni di trazione.
    last = np.zeros(len(f))
    for it in range(2000):
        known = np.flatnonzero(active)
        unknown = np.r_[
            np.flatnonzero(~active), np.arange(len(active), len(active) + nr, dtype=int)
        ]
        u = np.zeros(len(f))
        u[known] = -offset[known]
        u[unknown] = lin(
            k[np.ix_(unknown, unknown)], (f - k @ u)[unknown], assume_a="sym"
        )
        reactions = (k @ u - f)[: len(B)]
        reactions[~active] = 0.0
        gaps = u[: len(B)] + offset
        if np.min(gaps) < -1e-8:
            z = np.where(gaps < -1e-8)[0]
            alpha = (last[z] + offset[z]) / (last[z] - u[z])
            i = np.argmin(alpha)
            last += alpha[i] * (u - last)
            active[z[i]] = True
        elif np.min(reactions) < -1e-5:
            last = u
            active[np.argmin(reactions)] = False
        else:
            break
    else:
        raise ValueError("convergence")
    U = np.zeros(nd)
    U[pivot] = T @ u if nr else u
    if nr:
        U[-3:] = u[-3:]
    U[rest] = Q.solve(F[rest] - Ki.T @ U[pivot])
    print0(
        "iter",
        it,
        "ground",
        [
            (seg[i] + 1, X[i].round(1), round(v, 1))
            for i, v in zip(ground, reactions)
            if v > 0.001
        ],
        "upper",
        [
            (seg[i] + 1, X[i].round(1), round(v, 1))
            for i, v in zip(up, reactions[len(ground) :])
            if v > 0.001
        ],
    )
    assert (
        abs(sum(reactions[: len(ground)]) - P - (mass * 9.81 if weights else 0)) < 0.002
    )
    assert np.max(abs(K @ U - F - B.T @ reactions)) < 0.01
    D = U[: 6 * N].reshape(-1, 6)[:, :3]
    S = []
    forces = []
    for dof, T, k, f in elems:
        r = (k @ (T @ U[dof]) - f).reshape(2, 6)
        forces.append(r)
        sn = abs(r[:, 0]) / A + (abs(r[:, 4]) + abs(r[:, 5])) * b / 2 / I
        tau = abs(r[:, 3]) / (2 * (b - t) ** 2 * t)
        S.append(np.sqrt(sn**2 + 3 * tau**2).max())
    forces = np.array(forces)
    idx = np.argmax(S)
    mx = max(S)
    print0("critical", forces[idx])
    print0(
        "max",
        mx,
        seg[idx] + 1,
        X[idx],
        "disp corners",
        np.round(D[corners], 2),
        "q",
        R[:5] @ coef,
        "mass",
        mass,
        "lengths",
        lens,
        "I",
        I,
    )
    print0(
        case,
        "b,t",
        b,
        t,
        "P",
        P,
        "stress",
        round(mx, 3),
        "seg",
        seg[idx] + 1,
        "peak",
        round(-min(D[up, 2]), 3),
        "min",
        round(-max(D[up, 2]), 3),
        "center",
        round(-U[-3], 3) if nr else "-",
        "new ground",
        round(sum(reactions[: len(ground)][X[ground, 2] > 0]), 3),
        "iter",
        it,
    )
    return dict(
        V=V,
        X=X,
        D=D,
        S=np.array(S),
        seg=np.array(seg),
        mass=mass,
        top=top,
        q=R[:5] @ coef,
        up=up,
        center=-U[-3] if nr else None,
        idx=idx,
        corners=corners,
        active=active,
        forces=forces,
        reactions=reactions,
        ground=ground,
        U=U,
    )


if __name__ == "__main__":
    import argparse

    p = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    p.add_argument(
        "--forza",
        type=float,
        default=500,
        help="Forza verticale trasmessa dalla lastra, in N",
    )
    p.add_argument(
        "--caso",
        choices=["line", "uniform", "rigid"],
        default="line",
        help="line = distribuzione centrata, uniform = intensità costante, rigid = lastra rigida",
    )
    p.add_argument(
        "--dimensioni",
        nargs=3,
        type=float,
        default=[1200, 660, 390],
        metavar=("L", "W", "H"),
    )
    p.add_argument("--lato", type=float, default=40)
    p.add_argument("--parete", type=float, default=2)
    p.add_argument("--sfalsamento", type=float, default=60)
    p.add_argument(
        "--passo", type=float, default=25, help="Lunghezza massima degli elementi"
    )
    p.add_argument(
        "--a-terra",
        action="store_true",
        help="Tutti i correnti inferiori sono alla stessa quota",
    )
    p.add_argument(
        "--senza-peso", action="store_true", help="Esclude il peso proprio del telaio"
    )
    p.add_argument("--dettagli", action="store_true")
    a = p.parse_args()
    L, W, H = a.dimensioni
    r = solve(
        a.forza,
        a.passo,
        a.caso,
        not a.senza_peso,
        L,
        W,
        H,
        a.lato,
        a.parete,
        a.sfalsamento,
        a.dettagli,
        a.a_terra,
    )
    print(f"Forza trasmessa dalla lastra   {a.forza:.1f} N")
    print(f"Massa del telaio               {r['mass']:.3f} kg")
    print(f"Elementi di trave              {len(r['S'])}")
    print(
        f"Reazione totale del suolo      {sum(r['reactions'][:len(r['ground'])]):.2f} N"
    )
    print(f"Discesa massima del bordo      {-min(r['D'][r['up'],2]):.3f} mm")
    if r["center"] is not None:
        print(f"Discesa al centro della lastra {r['center']:.3f} mm")
    print(
        f"Tensione equivalente nominale  {max(r['S']):.3f} MPa (tratto {r['seg'][r['idx']]+1})"
    )
    print("Risultati indicativi. Nessuna verifica di sicurezza o di portata.")
