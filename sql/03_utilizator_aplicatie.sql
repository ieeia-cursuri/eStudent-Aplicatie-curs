-- =====================================================================
-- eStudent - utilizatorul cu care se conecteaza serverul aplicatiei
-- Principiul privilegiului minim: aplicatia NU foloseste contul de
-- administrare (postgres). Contul estudent_app poate doar citi si
-- modifica datele; nu poate crea, modifica sau sterge tabele.
-- Parola este una de laborator; intr-o instalare reala se schimba.
-- =====================================================================
CREATE ROLE estudent_app LOGIN PASSWORD 'estudent_app_parola';

GRANT CONNECT ON DATABASE estudent TO estudent_app;
GRANT USAGE ON SCHEMA public TO estudent_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO estudent_app;
-- coloanele IDENTITY folosesc secvente: aplicatia are nevoie de ele la INSERT
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO estudent_app;
