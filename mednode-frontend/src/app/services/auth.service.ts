import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

export interface LoginResponse {
  token: string;
  email: string;
  role: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly API_URL = 'http://localhost:8080/api/v1/auth';
  private currentUserSubject = new BehaviorSubject<LoginResponse | null>(this.getStoredUser());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.API_URL}/login`, { email, password }).pipe(
      tap(response => {
        sessionStorage.setItem('mednode_token', response.token);
        sessionStorage.setItem('mednode_user', JSON.stringify(response));
        this.currentUserSubject.next(response);
      })
    );
  }

  logout(): void {
    sessionStorage.removeItem('mednode_token');
    sessionStorage.removeItem('mednode_user');
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    return sessionStorage.getItem('mednode_token');
  }

  getStoredUser(): LoginResponse | null {
    const userStr = sessionStorage.getItem('mednode_user');
    return userStr ? JSON.parse(userStr) : null;
  }

  getUserRole(): string | null {
    const user = this.getStoredUser();
    return user ? user.role : null;
  }

  getUserEmail(): string | null {
    const user = this.getStoredUser();
    return user ? user.email : null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }
}
