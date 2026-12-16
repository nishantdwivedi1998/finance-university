# Finance University

Hi, I'm Nishant. I work in semiconductor quality and reliability, and I'm also learning finance from the very basics. This site is my finance notebook.

I'm learning finance properly, one small topic at a time, and writing what I learn here in simple words so I understand it well. Every day I add a few new lessons, starting with personal finance basics and slowly moving to the stock market, accounting, economics and more advanced stuff. Each lesson has simple explanations, Indian examples with real calculations, a small quiz and some calculators to play with.

Live site: https://nishantdwivedi1998.github.io/finance-university/

## How it works

- Lessons are plain text files in `content/lessons/`. The format is explained in `content/lessons/LESSON-FORMAT.md`.
- The full course map is in `content/curriculum.json`. Topics without a lesson yet show as "coming soon".
- `python3 build.py` turns the content into `assets/data.js`. The site itself is just `index.html`, `assets/app.js` and `assets/style.css`, no frameworks.
- My progress, notes, bookmarks and quiz scores stay in my browser. The Settings page can export them as a backup file.

To run it locally:

```
python3 build.py
python3 -m http.server 8000
```

These are my study notes, not financial advice. The numbers in examples are made up to keep the maths simple.
