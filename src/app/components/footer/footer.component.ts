import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: `
    <footer class="site-footer">
      <div class="container">
        <p>
          Exercise data from the open-source
          <a href="https://wger.de" target="_blank" rel="noopener">wger Workout Manager</a> API
          (CC-BY-SA). Built for INF 133 A5.
        </p>
      </div>
    </footer>
  `,
})
export class FooterComponent {}
