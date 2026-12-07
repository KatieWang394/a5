# A5
## Authors
Names: Yueshan Wang and Jiaxun Huang

Emails: yueshaw@uci.edu and jiaxunh1@uci.edu

Note: the README template uses the word "app" to mean the "website" OR "mobile app" you build for this project.

## Project Basics
1. What framework(s) did you use?

   We built LiftPlan with Angular 19, using standalone components, signals, and Angular Router. Bootstrap 5 provides base styles, and we wrote custom CSS for the app’s appearance. We used Chart.js 4 for the strength progress chart and the public wger REST API for exercise data.



2. How can we run your app? Let us know any packages that need to be installed, what folder to start in, and either what file to open or what command(s) to run.

   Use Node.js 22 and npm. From the project root, where `package.json` is located, run:

   npm install
   npx ng serve

   Open [http://localhost:4200](http://localhost:4200). An internet connection is needed to load exercise data from wger. The app’s public API requests require no key. Plans, workout logs, and preferences are stored in the current browser, so they do not carry over to another browser and are removed if you clear the site’s data. [Angular version compatibility](https://angular.dev/reference/versions)



3. How long, in hours, did it take you to complete this assignment?

   Yueshan spent 10 hours and Jiaxun spent 10 hours on planning, implementation, testing, documentation, and the demo.



4. What online resources did you consult when completing this assignment? List specific URLs, and cite example queries given to any AI tools.

   We consulted the [wger REST API documentation](https://wger.readthedocs.io/en/latest/api/api.html), [Angular documentation](https://angular.dev/), [Chart.js documentation](https://www.chartjs.org/docs/), [Bootstrap 5 documentation](https://getbootstrap.com/docs/5.3/getting-started/introduction/), and the [INF 133 course resources](https://canvas.eee.uci.edu/courses/85916/pages/resources).

   We used ChatGPT for UI prototyping and check the implementation against the rubric.

   - “Assess whether a workout plan generator using the wger API is feasible for this assignment.”
   - “Review the current code against the A5 requirements and identify gaps without changing the implementation.”



5. What classmates or other individuals did you consult as part of this assignment? What did you discuss?

   I asked the professor whether missing exercise images from the wger API would affect our grade. The professor said there would be no deduction as long as we displayed placeholders for exercises without images.



## Requirements
### Overall
6. How many assignment points do you believe you completed (replace the *'s with your numbers)?

12/10
- 1/1 Styling
- 1/1 Re-used Component
- 1/1 Multiple pages
- 2/2 Interactivity
- 3/3 Advanced feature
- 2/2 Use of design/ accessibility principle (1 base + 1 bonus)
- 2/2 Overall compelling submission (1 base + 1 bonus)

### Part 1: Styling
7. In a couple of sentences, describe what **styling** you applied to your app to differentiate it from your framework's default components. Make sure to point out your colors, font, and other CSS property.

   We used Oswald for headings and buttons to give LiftPlan a gym-poster feel, with a system font for readable body text. A charcoal and warm-gray palette with orange accents ties the pages together. Shared CSS variables keep the theme consistent, while pill-shaped buttons and muscle tags, subtle card shadows, and visible focus rings give the controls a distinct appearance.



### Part 2: Basic features
In a couple of sentences each, describe your app's ...

8. re-usable components.

   `ExerciseCard` appears in both the exercise library and the related-exercises section on the detail page. `PlanDay` supports a preview mode in Generate and an editable mode in My Plan. The exercise library and detail page share `AddToPlanDialog`, and Today and History share `UnitToggle`.



9. pages.

   - Generate: builds a weekly workout plan from four questions.
   - Exercises: lets users browse and filter the exercise library and search loaded results by name.
   - Exercise Detail: shows exercise instructions, targeted muscles, images when available, and personal strength progress.
   - My Plan: lets users review and edit their saved plan.
   - Today: lets users choose a training day and log their workout.
   - History: shows completed workouts and links to exercise progress.



10. interactive feature(s).

    Users can generate a plan, swap suggested exercises, and edit sets, reps, notes, and exercise order. The exercise library stores its filters in the URL so users can return from a detail page without losing their selections. During a workout, users can switch between one-row and per-set logging, recall the last weight used for an exercise, and display weights in pounds or kilograms.



### Part 3: Advanced feature
11. What advanced feature did your app implement? In **about a paragraph**, describe the feature, making sure to justify how it meaningfully impacts the user experience.

    LiftPlan uses the public wger REST API to build plans from a real exercise library. The generator determines which muscle groups the selected training split needs and uses RxJS `forkJoin` to fetch candidates in parallel, with a separate request for each muscle group. It filters candidates by available equipment and favors exercises with images. The exercise library sends muscle and category filters to the API and supports pagination. The detail page makes separate requests for the selected exercise and related exercises. We cache responses, normalize English-language entries, remove duplicate names within a result page, and show a muscle diagram when a photo is unavailable. This lets users build an equipment-appropriate plan by answering four questions. The app also stores plans, workout drafts, history, and remembered weights in `localStorage`, so users can resume after a refresh and see their strength progress over time.



### Part 4: Design & accessibility
12. In about a paragraph, describe the design or accessibility principle that your app demonstrates, making sure to justify both **WHY that principle mattered** to prioritize for your app specifically, and HOW that principle is demonstrated in your app's functionality.

    Responsive design: We designed LiftPlan for two common situations: planning or reviewing progress on a larger screen, and logging sets on a phone between exercises. On phones, the desktop navigation moves to a bottom tab bar within thumb reach. Training days can collapse, My Plan shows compact exercise rows that expand for editing, and the exercise library collapses its filter panel. Today’s one-row mode lets users enter weight and reps once per exercise when all sets use the same values.

    Accessibility: Workout logging and filtering change the screen frequently, so we wanted screen-reader users to receive the same feedback as sighted users. Live regions announce updates such as an exercise being added or the number of matching results changing. The strength chart has a text summary and a data-table view, and its lines use solid and dashed styles to distinguish the two series. Keyboard users can skip to the main content, see a visible focus indicator, and close native dialogs with Escape. The app also respects the system’s reduced-motion preference for CSS and chart animations.


