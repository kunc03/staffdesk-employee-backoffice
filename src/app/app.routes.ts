import { Routes } from '@angular/router';
import { authGuard, formCanDeactivateGuard, guestGuard } from './guards/auth.guard';
import { AddEmployeePageComponent } from './pages/add-employee/add-employee-page.component';
import { EditEmployeePageComponent } from './pages/edit-employee/edit-employee-page.component';
import { EmployeeDetailPageComponent } from './pages/employee-detail/employee-detail-page.component';
import { EmployeeListPageComponent } from './pages/employee-list/employee-list-page.component';
import { LoginPageComponent } from './pages/login/login-page.component';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPageComponent,
    canActivate: [guestGuard],
    title: 'Login — StaffDesk Backoffice',
  },
  {
    path: 'employees',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        component: EmployeeListPageComponent,
        title: 'Employees — StaffDesk Backoffice',
      },
      {
        path: 'add',
        component: AddEmployeePageComponent,
        canDeactivate: [formCanDeactivateGuard],
        data: { hideBottomNav: true },
        title: 'Add Employee — StaffDesk Backoffice',
      },
      {
        path: ':username/edit',
        component: EditEmployeePageComponent,
        canDeactivate: [formCanDeactivateGuard],
        data: { hideBottomNav: true },
        title: 'Edit Employee — StaffDesk Backoffice',
      },
      {
        path: ':username',
        component: EmployeeDetailPageComponent,
        title: 'Employee Detail — StaffDesk Backoffice',
      },
    ],
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'employees',
  },
  {
    path: '**',
    redirectTo: 'employees',
  },
];
