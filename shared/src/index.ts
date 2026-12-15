// Tipurile comune serverului (api/) si interfetei (web/): forma datelor trimise intre ele.
// Aici stau DOAR tipuri (interface, type): fara functii, clase, enum sau constante.
// Se importa numai cu `import type`, deci dispar la compilare si nu ajung in codul rulat.
export type * from './status.js';
export type * from './faculty.js';
export type * from './students.js';
export type * from './catalog.js';
export type * from './enrolments.js';
export type * from './auth.js';
export type * from './reports.js';
export type * from './email-confirmation.js';
