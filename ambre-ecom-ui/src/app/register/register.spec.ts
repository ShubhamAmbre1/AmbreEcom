import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RegisterComponent } from './register';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the backend message when the user already exists', () => {
    component.registerForm.setValue({
      fullName: 'Mandar Ambre',
      email: 'mandar@example.com',
      username: 'mandar',
      password: 'm@123',
      confirmPassword: 'm@123'
    });
    component.onSubmit();

    const request = http.expectOne('http://localhost:8080/core/auth/register');
    expect(request.request.body).toEqual({
      fullName: 'Mandar Ambre',
      email: 'mandar@example.com',
      username: 'mandar',
      password: 'm@123'
    });
    request.flush({
      message: 'User already exists',
      isSuccess: false
    });

    expect(component.errorMessage).toBe('User already exists');
  });

  it('shows the backend exception message', () => {
    component.registerForm.setValue({
      fullName: 'Mandar Ambre',
      email: 'mandar@example.com',
      username: 'mandar',
      password: 'm@123',
      confirmPassword: 'm@123'
    });
    component.onSubmit();

    const request = http.expectOne('http://localhost:8080/core/auth/register');
    request.flush(
      {
        timestamp: '2026-12-18T21:44:12.464641',
        status: 500,
        error: 'Internal Server Error',
        message: 'Something went wrong',
        path: '/core/auth/register'
      },
      { status: 500, statusText: 'Internal Server Error' }
    );

    expect(component.errorMessage).toBe('Something went wrong');
  });
});
