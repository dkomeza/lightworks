# lightworks

Ten projekt symuluje czterowlotowe skrzyżowanie z dynamiczną kontrolą sygnalizacji świetlnej. Pojazdy nadjeżdżają z czterech stron (Północ, Wschód, Południe, Zachód) i poruszają się zgodnie z ustalonym kierunkiem (`lewo`, `prosto`, `prawo`). System w każdej klatce wybiera, które pasy dostaną zielone światło, kierując się poziomem irytacji pojazdów.

---

## Główna idea

Celem symulacji jest:

- Pozwalać jedynie na bezpieczne ruchy pojazdów w danym kroku symulacji.
- Priorytetowo traktować pojazdy o największej irytacji kierowców.
- Dynamicznie sterować sygnalizacją świetlną tak, aby maksymalizować przepustowość i minimalizować czas oczekiwania.

Każda droga ma do 3 pasów wyjazdowych, każdy z nich obsługuje jeden lub więcej kierunków (`w lewo`, `prosto`, `w prawo`). Na jednej drodze nie mogą istnieć dwa pasy obsługujące ten sam kierunek.

---

## Algorytm sterowania światłami

Symulacja używa algorytmu, który w każdej klatce:

### Generowanie kandydatów

- Każdy pas, na którym czekają pojazdy, zostaje kandydatem.
- Pas jest oceniany na podstawie sumy irytacji pojazdów w kolejce:
  - Pierwsze 3 pojazdy liczą się w pełni.
  - Dalsze pojazdy mają coraz mniejszy wpływ. (irytacja dzielona przez n, gdzie n to ich kolejność w kolejce).

### Wykrywanie kolizji

Dwa ruchy pojazdów są sprzeczne, jeśli:

- Zmierzają do tego samego wylotu (nałożenie się wylotów),
- Przecinają się na środku skrzyżowania (np. lewoskręt kontra jazda na wprost z naprzeciwka).

### ✅ Optymalne dobieranie zielonych pasów

Zamiast wybierać najlepsze pasy jeden po drugim, algorytm:

1. Generuje wszystkie możliwe podzbiory kandydatów bez kolizji,
2. Oblicza łączną punktację (irytację) każdego podzbioru,
3. Wybiera zestaw o najwyższej łącznej wartości,
4. Tylko te pasy dostają zielone światło w danym kroku.

---

## 🚗 Zachowanie pojazdów

- W każdej klatce zwiększają swój `czas oczekiwania` i `irytację`.
- Irytacja jest funkcją czasu oczekiwania:
  - Dla pierwszych 5 kroków: `irytacja = czas oczekiwania`,
  - Po 5 krokach: `irytacja = 2^(czas - 4) + 3`. (Wzrost wykładniczy po 5 krokach).
- Jeśli ich pas ma zielone światło i kierunek jest dozwolony — pojazd przejeżdża skrzyżowanie.

---

## 🛠️ Jak uruchomić

### Wymagania

- Node.js (zalecana wersja 22.x lub nowsza) lub [Bun](https://bun.sh/).

### Instalacja

1. Zainstaluj zależności:
   ```bash
   npm install
   ```
2. Wybuduj projekt:
   ```bash
   npm run build
   ```

### Uruchomienie

#### Cli

Uruchom symulację w trybie konsolowym:

```bash
npm run start data/input.json data/output.json
```

#### GUI

W przypadku niedostarczenia pliku wejściowego (lub wyjściowego), interfejs graficzny zostanie uruchomiony automatycznie:
Po uruchomieniu, otwórz przeglądarkę i przejdź do `http://localhost:5500`. Interfejs graficzny pozwala na interakcję z symulacją, w tym dodawanie pojazdów i obserwowanie działania algorytmu w czasie rzeczywistym. Na środku znajdują się trzy przyciski:

- **Play**: Uruchamia jeden krok symulacji.
- **Upload**: Pozwala na załadowanie pliku wejściowego.
- **Reset**: Resetuje symulację do stanu początkowego.

Dodatkowo przy każdej z dróg znajduje się przycisk pozwalający na dodanie pasa ruchu.

```bash
npm run start
```
