import { SetMetadata } from '@nestjs/common';

// Cheia sub care se pastreaza informatia "ruta este publica" (metadate atasate rutei)
export const IS_PUBLIC = 'isPublic';

// @Public(): ruta se poate apela fara autentificare (de exemplu, chiar autentificarea).
// SetMetadata ataseaza metadatele; garda AuthGuard le citeste cu Reflector.
export const Public = () => SetMetadata(IS_PUBLIC, true);
