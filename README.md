# Memory Shelves: Philosophy Final Project

Memory Shelves is an interactive study application developed for an Essentials of Philosophy final project. It combines flashcards, categorization, active recall, and a visual bookshelf to help students organize their course material.

## Project concept

Rather than presenting exam questions as an isolated list, Memory Shelves associates each question with a philosopher or philosophical subject. The bookshelf provides a consistent visual location for each group of ideas. Students can use those associations to organize their knowledge, revisit unfamiliar ideas, and practice recalling answers.

The project is a study aid, not an official course or university service.

## Features

- Interactive bookshelves organized into 12 philosopher and topic groups.
- Four study modes: Placement, Hide Answer, Hide Question, and Browse. Placement and Browse show the original blanks filled with underlined answers; recall modes retain separate questions and answers.
- Multi-select exam and shelf filters that preserve existing progress. Inactive shelves can be shown as collapsed titles or hidden entirely.
- Manual shelf placement, optional shelf hints, and self-assessed Auto Place.
- Original exam-question order or shuffled practice.
- Selected-material and full-study resets.
- Responsive flashcard and bookshelf layouts with three wood themes.
- Guided first-visit tutorial and an in-site Help menu.
- Browser-local progress and saved study preferences without an account or server-side database.

## Study material

| Exam | Questions | Coverage |
| --- | ---: | --- |
| Exam 1 | 52 | Foundations and Pre-Socratics, Plato, Aristotle, Epicurus, Stoicism |
| Exam 2 | 42 | Descartes, Locke, Kant, Nietzsche |
| Exam 3 | 22 | Husserl, Heidegger, Derrida |
| **Total** | **116** | **12 shelves** |

Each book corresponds to one numbered question, including questions with multiple parts. The 116 questions contain 304 original fill-in-the-blank positions: 114 in Exam 1, 101 in Exam 2, and 89 in Exam 3. Prompts preserve the wording and context of the graded exam records, and answers include only the text expected in the blanks, in order. Placement and Browse insert exact answer entries into their original blanks and underline them. In the recall modes, the separate answer list uses square brackets on multi-blank cards to keep a comma-containing entry together. The personal true/false question at the end of Exam 3 is not included.

## Getting started

Open the deployed site in a modern browser. The tutorial introduces the bookshelf, study modes, filtering, and practice controls. Help is accessible at any time. Use Feedback to report a question or answer issue and include the card's exam and question reference.

To run from the repository locally, serve its root directory over HTTP rather than opening the HTML file directly:

```sh
python -m http.server 8000
```

Open http://localhost:8000 in a browser.

## Technical overview

The site uses HTML, CSS, JavaScript modules, and a JSON study dataset. It has no runtime package dependencies or build step.

- `index.html`: application structure.
- `css/site.css`: responsive layouts, interactive books, and theme styles.
- `js/app.js`: study interface and browser-local persistence.
- `js/study.js`: question ordering, queue operations, and placement logic.
- `js/tutorial.js`: guided tutorial and interface highlights.
- `data/final-exam.json`: questions, answers, and shelf associations.

Progress, question order, layout, theme, study mode, selected exams and shelves, and inactive-shelf visibility are stored locally in the browser and restored on return. Clearing browser site data or switching browsers or devices can remove or separate saved progress and preferences.

## License

The software is distributed under the MIT License. See [LICENSE](LICENSE). The course material is included as a study resource; the software license does not grant any separate rights to third-party course material.
