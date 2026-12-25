# ІДЗ №1 — JS, зчитувач PDF

Чорнобук В. В., КІУКІу-25-1. [Умова ІДЗ](https://knureigs.github.io/itech/idz1.html).

Завантажте один із PDF зі [сторінки факультету КІІТ](https://nure.ua/studentam/stipendialniy-reyting/fakultet-kiu) і виберіть його на вебсторінці. Файл обробляється локально через File API та PDF.js 4.10.38. Таблицю можна фільтрувати за групою або П.І.Б.

Перевірені PDF КІІТ:

| Документ | Сторінок | Записів |
| --- | ---: | ---: |
| [КІУКІу, 1 курс, весна 2026](https://nure.ua/wp-content/uploads/Rank_stipendiya/CEC/1_kurs_Bachelor/summer_2026/1-kurs-kiukiu.pdf) | 2 | 31 |
| [КІУКІу, 2 курс, весна 2026](https://nure.ua/wp-content/uploads/Rank_stipendiya/CEC/2_kurs_Bachelor/summer_2026/2-kurs-kiukiu.pdf) | 1 | 15 |
| [КІУКІ, 1 курс, осінь 2026](https://nure.ua/wp-content/uploads/Rank_stipendiya/CEC/1_kurs_Bachelor/autumn_2026/1-kurs_kiuki_-kiit.pdf) | 3 | 80 |

Підтримуються документи з текстовим шаром; OCR для сканів не передбачено.

Для локального запуску виконайте в каталозі проєкту `python -m http.server 8000 --bind 127.0.0.1` і відкрийте <http://127.0.0.1:8000/>.
