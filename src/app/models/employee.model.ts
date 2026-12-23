export type EmployeeStatus = 'Active' | 'Probation' | 'On Leave' | 'Contract' | 'Inactive';

export interface Employee {
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string;
  basicSalary: number;
  status: EmployeeStatus | string;
  group: string;
  description: string;
}

export type SortColumn =
  | 'username'
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'birthDate'
  | 'basicSalary'
  | 'status'
  | 'group'
  | '';

export type SortDirection = 'asc' | 'desc';

export interface EmployeeFilterState {
  searchQuery: string;
  group: string;
  status: string;
  sortColumn: SortColumn;
  sortDirection: SortDirection;
  pageSize: number;
  currentPage: number;
}

export type ToastVariant = 'edit' | 'delete' | 'success' | 'info';

export interface ToastNotification {
  id: number;
  variant: ToastVariant;
  title: string;
  message: string;
}
