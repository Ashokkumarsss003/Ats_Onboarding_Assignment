import { 
  Tenant, 
  Employee, 
  NotificationItem 
} from '../types';

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'tenant-acme',
    name: 'Acme Enterprise Inc.',
    code: 'ACME-US',
    domain: 'acme.corp',
    currency: 'USD',
    timezone: 'America/New_York',
    logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=100&h=100&fit=crop',
    employeeCount: 1240
  },
  {
    id: 'tenant-vertex',
    name: 'Vertex Global Solutions',
    code: 'VERTEX-EU',
    domain: 'vertexglobal.io',
    currency: 'EUR',
    timezone: 'Europe/London',
    logo: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=100&h=100&fit=crop',
    employeeCount: 680
  },
  {
    id: 'tenant-techpulse',
    name: 'TechPulse APAC Systems',
    code: 'TECHPULSE-SG',
    domain: 'techpulse.asia',
    currency: 'SGD',
    timezone: 'Asia/Singapore',
    logo: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=100&h=100&fit=crop',
    employeeCount: 420
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-2',
    title: 'New Candidate Stage Movement',
    message: 'Liam O\'Connor moved to OFFER EXTENDED stage for Senior Full-Stack Engineer.',
    timestamp: '3 hours ago',
    type: 'SYSTEM',
    read: false
  }
];
