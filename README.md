# Vlog IT

Vlog IT e primul site pe care l-am făcut ca probă de intrare în departamentul de IT al Politehnicii din București. Pe site poți să postezi vloguri și să le votezi pe cele care îți plac. Dacă vrei să găsești un vlog, poți să-l cauți după titlu sau să alegi un tag. Cele trei vloguri cu cele mai multe voturi apar în clasament.

## Cum am făcut site-ul

Am folosit React pentru pagini, CSS pentru aspect și Vite pentru build. În loc să scriu de trei ori codul care afișează un vlog, am făcut un singur card și l-am folosit pe profil, în lista de vloguri și în clasament.

Pentru server am folosit Node.js cu Express, iar pentru baza de date am ales SQLite. Pentru fiecare vot salvez cine a votat și la ce vlog. Așa, votul rămâne după refresh și aceeași persoană nu poate vota de două ori același vlog. Ca bonus, am adăugat și opțiunea de a modifica sau șterge propriile postări.

## Ce am învățat și unde m-am blocat

Cel mai mult mi-a plăcut frontendul. M-am blocat la pagina de vloguri pe telefon. Pe laptop, lista și clasamentul încăpeau una lângă alta. Pe telefon, trebuia să treci de toate cele trei vloguri din clasament ca să ajungi la restul postărilor. Până la urmă, am lăsat câte un card la vedere în fiecare secțiune și am pus săgeți ca să poți trece la următorul. Aici am înțeles că nu ajunge doar să micșorez ce am făcut pe laptop.

Mi s-a părut interesantă și partea cu GitHub. Până acum încărcam fișierele direct în secțiunea Releases, fără să fac commit sau push. La proba asta am învățat diferența: cu un commit salvez o etapă din proiect pe calculator, iar cu push trimit commiturile pe GitHub.
