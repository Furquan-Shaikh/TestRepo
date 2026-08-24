import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { routeFadeAnimation } from 'src/app/shared/animations/route-animations';

@Component({
  selector: 'app-employee-hr-main-container',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './employee-hr-main-container.component.html',
  styleUrls: ['./employee-hr-main-container.component.scss'],
  animations: [routeFadeAnimation],
})
export class EmployeeHrMainContainerComponent {
  isSidebarOpen = false;
   isOnboardingOpen = false;
   toggleOnboarding() {
    this.isOnboardingOpen = !this.isOnboardingOpen;
  }

  toggleSidebar(): void {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  closeSidebar(): void {
    this.isSidebarOpen = false;
  }

  getRouteKey(outlet: RouterOutlet | null): string {
    // RouterOutlet getters throw when accessed before activation.
    if (!outlet || !outlet.isActivated) {
      return 'root';
    }

    const animationKey = outlet.activatedRoute.snapshot.data?.['animation'];
    if (typeof animationKey === 'string' && animationKey.trim().length > 0) {
      return animationKey;
    }

    const routePath = outlet.activatedRoute.routeConfig?.path;
    return typeof routePath === 'string' && routePath.trim().length > 0 ? routePath : 'root';
  }
}
