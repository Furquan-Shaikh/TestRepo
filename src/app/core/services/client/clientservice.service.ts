import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ClientService {
  private readonly registerUrl = environment.clientRegisterUrl ?? `${environment.baseUrl ?? 'http://localhost:8888'}/api/client/register`;
  private readonly loginUrl = environment.clientLoginUrl ?? `${environment.baseUrl ?? 'http://localhost:8888'}/api/client/login`;
  private readonly profileUrl = `${environment.baseUrl ?? 'http://localhost:8888'}/api/client/profile`;

  private publicHttp: HttpClient;

  constructor(private http: HttpClient, httpBackend: HttpBackend) {
    this.publicHttp = new HttpClient(httpBackend);
  }

  registerClient(formData: FormData): Observable<any> {
    return this.publicHttp.post<any>(this.registerUrl, formData);
  }

  login(data: any): Observable<any> {
    return this.publicHttp.post<any>(this.loginUrl, data);
  }

  getProfile(): Observable<any> {
    return this.http.get(this.profileUrl);
  }
}
