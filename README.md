# Calcolo del tavolo di Escher

[Apri la simulazione 3D](https://zurillion.github.io/calcolo-tavolo-escher/)

Il telaio è composto da 18 tratti di tubolare quadro saldati in un unico percorso chiuso. L'applicazione permette di ruotare il modello, seguire il percorso, visualizzare la deformazione e confrontare tensioni e spostamenti per 64 scenari di carico e appoggio. **Copia link** conserva i parametri e la vista selezionata.

## Uso locale

Apri `index.html` in un browser moderno. Non serve una compilazione. La condivisione tramite URL richiede il sito pubblicato.

## Ipotesi di calcolo

Le dimensioni sono indicative. Il telaio è in acciaio S235, misura 1.200 × 660 × 390 mm e ha una sezione cava di 40 × 40 × 2 mm. La simulazione confronta un carico distribuito sul bordo con una lastra rigida appoggiata. La forza indicata include la lastra. Il peso del telaio è calcolato a parte.

Il modello FEM usa travi elastiche, giunzioni rigide e contatti unilaterali. Le stime non certificano la portata del tavolo o la resistenza di vetro e saldature. Le grandi deformazioni limitano l'affidabilità del modello lineare.

## Riproduzione di un caso

Con Python 3, NumPy e SciPy installati, esegui

```sh
python3 Telaio-FEM.py --forza 500 --passo 25
```

Per le opzioni disponibili usa `python3 Telaio-FEM.py --help`. Il sito mostra i casi precalcolati contenuti in `fem.js`. Il modello originale è disponibile in `Telaio.glb`.
