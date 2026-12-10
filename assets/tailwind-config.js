// Tailwind Play CDN configuration. Theme colours mirror the tokens in app.css.
tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        accent: '#19D3C5',
        'accent-ink': '#04151A',
        fg: '#E6F4F1',
        muted: '#8FA5AF',
        line: '#1B3542',
        panel: '#0D1923',
        ok: '#55E878',
        scrim: 'rgba(7,17,26,.94)'
      }
    }
  }
};
