# Chemistry lab

A browser bench for school chemistry. The shelf shows each chemical by name and formula. You can pour into a test tube, beaker, or flask, pass a safety check, and load a chemistry experiment.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000/lab](http://localhost:3000/lab).

## API key

Copy `.env.example` to `.env.local` when the English lab analyst is connected:

```bash
GROQ_API_KEY=
```

The bench does not need that key. Formulas in the vessel and the equation panel stay on screen when the key is missing or the analyst is off. A missing key must not hide a checked equation.
