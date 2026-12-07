import { Routes } from '@angular/router';
import { GeneratorComponent } from './pages/generator/generator.component';
import { ExerciseListComponent } from './pages/exercise-list/exercise-list.component';
import { ExerciseDetailComponent } from './pages/exercise-detail/exercise-detail.component';
import { PlanComponent } from './pages/plan/plan.component';
import { TodayComponent } from './pages/today/today.component';
import { HistoryComponent } from './pages/history/history.component';

export const routes: Routes = [
  { path: '', component: GeneratorComponent, title: 'Generate a plan · LiftPlan' },
  { path: 'exercises', component: ExerciseListComponent, title: 'Exercise library · LiftPlan' },
  { path: 'exercises/:id', component: ExerciseDetailComponent, title: 'Exercise · LiftPlan' },
  { path: 'plan', component: PlanComponent, title: 'My plan · LiftPlan' },
  { path: 'today', component: TodayComponent, title: "Today's workout · LiftPlan" },
  { path: 'history', component: HistoryComponent, title: 'Workout history · LiftPlan' },
  { path: '**', redirectTo: '' },
];
