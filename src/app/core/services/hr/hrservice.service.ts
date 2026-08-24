import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class HrService {
  private readonly signupUrl = `${environment.baseUrl ?? 'http://localhost:8888'}/api/hr/signup`;
  private readonly loginUrl = environment.hrLoginUrl ?? `${environment.baseUrl ?? 'http://localhost:8888'}/api/hr/login`;
  private readonly profileUrl = `${environment.baseUrl ?? 'http://localhost:8888'}/api/hr/profile`;

  private publicHttp: HttpClient;

  constructor(private http: HttpClient, httpBackend: HttpBackend) {
    this.publicHttp = new HttpClient(httpBackend);
  }

  signup(data: any): Observable<any> {
    const payload = {
      fullName: (data.fullName || '').trim(),
      email: (data.email || '').trim(),
      password: data.password || '',
      clientCode: (data.clientCode || '').toString(),
    };

    console.log('Signup Payload:', payload);

    return this.publicHttp.post(this.signupUrl, payload);
  }

  login(data: any): Observable<any> {
    return this.publicHttp.post(this.loginUrl, data);
  }

  getProfile(): Observable<any> {
    return this.http.get(this.profileUrl);
  }
}
