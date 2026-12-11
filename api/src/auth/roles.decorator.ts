import { SetMetadata } from '@nestjs/common';
import type { Role } from './role.js';

export const ROLES_KEY = 'roles';

// @Roles('secretariat', 'profesor'): ruta este permisa doar utilizatorilor cu unul dintre roluri.
// Pe controler: pentru toate rutele lui; pe o metoda: inlocuieste regula controlerului.
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
