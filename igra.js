// Kombinacije su tekst da ne izgubimo nulu na početku, npr. "0123".
function napraviSifru(duzina, ponavljanje) {
    let sifra = "";
    while (sifra.length < duzina) {
        const cifra = String(Math.floor(Math.random() * 10));
        if (ponavljanje || !sifra.includes(cifra)) {
            sifra += cifra;
        }
    }
    return sifra;
}

function provjeri(tajna, pokusaj) {
    let naMjestu = 0;
    let vanMjesta = 0;
    let ostatakTajne = "";
    let ostatakPokusaja = "";

    // Prvo izdvajamo pogotke na pravom mjestu.
    for (let i = 0; i < tajna.length; i++) {
        if (tajna[i] === pokusaj[i]) {
            naMjestu++;
        } else {
            ostatakTajne += tajna[i];
            ostatakPokusaja += pokusaj[i];
        }
    }

    // replace uklanja samo prvo pojavljivanje te cifre iz ostatka.
    for (const cifra of ostatakPokusaja) {
        if (ostatakTajne.includes(cifra)) {
            vanMjesta++;
            ostatakTajne = ostatakTajne.replace(cifra, "");
        }
    }
    return { naMjestu, vanMjesta };
}

function greska(unos, duzina, ponavljanje) {
    if (unos === "") {
        return "Polje je prazno. Unesi kombinaciju.";
    }
    let vidjene = "";
    for (const znak of unos) {
        if (!"0123456789".includes(znak)) {
            return "Dozvoljene su samo cifre od 0 do 9.";
        }
        if (!ponavljanje && vidjene.includes(znak)) {
            return "Cifre se ne smiju ponavljati.";
        }
        vidjene += znak;
    }
    if (unos.length !== duzina) {
        return "Potreban broj cifara je " + duzina + ".";
    }
    return "";
}

// Kratka funkcija za pronalaženje elementa po njegovom id-u.
function element(id) {
    return document.getElementById(id);
}

const postavke = element("postavke");
const unos = element("unos");
const poruka = element("poruka");
const historija = element("historija");
const sat = element("sat");
const joker = element("joker");

let duzina, ponavljanje, brojPokusaja, sekunde;
let potroseno, pocetak, rok, interval;
let aktivna = false;

function procitajPostavke() {
    duzina = Number(postavke.duzina.value);
    ponavljanje = element("da").checked;
    sekunde = Number(postavke.vrijeme.value);

    // Broj pokušaja zavisi od težine: od 8 do 11.
    brojPokusaja = 8;
    if (duzina === 5) {
        brojPokusaja += 2;
    }
    if (ponavljanje) {
        brojPokusaja++;
    }
    element("najava").textContent = brojPokusaja + " pokušaja";
}

postavke.addEventListener("change", procitajPostavke);
procitajPostavke();

// Ako preglednik blokira spremanje, igra i dalje radi do zatvaranja stranice.
let pobjede = 0;
let porazi = 0;
let niz = 0;
let rekord = 0;
try {
    pobjede = Number(localStorage.getItem("skocko-pobjede"));
    porazi = Number(localStorage.getItem("skocko-porazi"));
    niz = Number(localStorage.getItem("skocko-niz"));
    rekord = Number(localStorage.getItem("skocko-rekord"));
} catch {
    element("upozorenje").hidden = false;
}

function prikaziStatistiku() {
    let procenat = 0;
    if (pobjede + porazi > 0) {
        procenat = Math.round(100 * pobjede / (pobjede + porazi));
    }
    element("pobjede").textContent = pobjede;
    element("porazi").textContent = porazi;
    element("procenat").textContent = procenat + "%";
    element("niz").textContent = niz;
    if (rekord > 0) {
        let rijec = " pokušaja";
        if (rekord === 1) {
            rijec = " pokušaj";
        }
        element("rekord").textContent = rekord + rijec;
    }
}

function sacuvajRezultat(pobjeda) {
    if (pobjeda) {
        pobjede++;
        niz++;
        if (rekord === 0 || potroseno < rekord) {
            rekord = potroseno;
        }
    } else {
        porazi++;
        niz = 0;
    }

    try {
        localStorage.setItem("skocko-pobjede", pobjede);
        localStorage.setItem("skocko-porazi", porazi);
        localStorage.setItem("skocko-niz", niz);
        localStorage.setItem("skocko-rekord", rekord);
    } catch {
        element("upozorenje").hidden = false;
    }
    prikaziStatistiku();
}
prikaziStatistiku();

// Jedan red za svaki potez, uključujući istek vremena i joker.
function dodajRed(broj, tekst, tacno, drugo) {
    element("prazno").hidden = true;
    const red = document.createElement("tr");
    for (const vrijednost of [broj, tekst, tacno, drugo]) {
        const polje = document.createElement("td");
        polje.textContent = vrijednost;
        red.appendChild(polje);
    }
    historija.appendChild(red);
}

// Pokušaj u historiji postaje dugme koje ga ponovo upisuje u polje.
function napraviDugme(kombinacija) {
    const polje = historija.lastElementChild.children[1];
    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.textContent = kombinacija;
    dugme.addEventListener("click", function () {
        unos.value = kombinacija;
        poruka.textContent = "";
        unos.focus();
    });
    polje.textContent = "";
    polje.appendChild(dugme);
}

function prikaziVrijeme() {
    const preostalo = Math.ceil((rok - Date.now()) / 1000);
    sat.textContent = preostalo + " s";
    if (preostalo <= 5) {
        sat.classList.add("hitno");
    } else {
        sat.classList.remove("hitno");
    }
}

function pripremiUnos() {
    element("brojac").textContent = potroseno + " / " + brojPokusaja;
    unos.value = "";
    unos.focus();
    prikaziVrijeme();
}

// Tajna kombinacija je lokalna promjenljiva ove funkcije.
function pokreniIgru() {
    let tajna = "";

    function zapocni(dogadjaj) {
        dogadjaj.preventDefault(); // Forma ne treba ponovo učitati stranicu.
        procitajPostavke();
        tajna = napraviSifru(duzina, ponavljanje);
        potroseno = 0;
        aktivna = true;

        element("pocetak").hidden = true;
        element("partija").hidden = false;
        element("igra").hidden = false;
        element("kraj").hidden = true;
        element("rjesenje").textContent = "";
        let opis = "Unesi 4 različite cifre.";
        if (duzina === 5) {
            opis = "Unesi 5 različitih cifara.";
        }
        if (ponavljanje) {
            opis = "Broj cifara: " + duzina + ". Ponavljanje je dozvoljeno.";
        }
        element("uslov").textContent = opis;
        historija.textContent = "";
        element("prazno").hidden = false;
        poruka.textContent = "";
        joker.disabled = false;
        element("opisJokera").textContent = "1 joker · Dodaj 10 s";

        pocetak = Date.now();
        rok = pocetak + sekunde * 1000;
        pripremiUnos();
        interval = setInterval(odbrojavaj, 200);
    }

    function zavrsi(pobjeda) {
        aktivna = false;
        clearInterval(interval);
        const trajanje = Math.floor((Date.now() - pocetak) / 1000);
        element("igra").hidden = true;
        element("kraj").hidden = false;
        if (pobjeda) {
            element("ishod").textContent = "Bravo, pogodak!";
        } else {
            element("ishod").textContent = "Nema više pokušaja!";
        }
        element("rjesenje").textContent = tajna;
        element("trajanje").textContent = "Pokušaji: " + potroseno + " / " + brojPokusaja
            + " · Trajanje: " + trajanje + " s";
        element("ponovo").focus();
        sacuvajRezultat(pobjeda);
    }

    function odbrojavaj() {
        // Ako je kartica bila u pozadini, obradimo svaki istekli potez.
        while (aktivna && Date.now() >= rok) {
            potroseno++;
            dodajRed(potroseno, "Isteklo", "–", "–");
            if (potroseno === brojPokusaja) {
                zavrsi(false);
                return;
            }
            rok += sekunde * 1000;
            poruka.classList.remove("rezultat");
            poruka.textContent = "Vrijeme je isteklo. Pokušaj ponovo.";
            pripremiUnos();
        }
        if (aktivna) {
            prikaziVrijeme();
        }
    }

    function posalji(dogadjaj) {
        dogadjaj.preventDefault();
        if (!aktivna || Date.now() >= rok) {
            odbrojavaj();
            return;
        }
        poruka.classList.remove("rezultat");
        poruka.textContent = greska(unos.value, duzina, ponavljanje);
        if (poruka.textContent !== "") {
            unos.focus();
            return;
        }

        const rezultat = provjeri(tajna, unos.value);
        potroseno++;
        dodajRed(potroseno, unos.value, rezultat.naMjestu, rezultat.vanMjesta);
        napraviDugme(unos.value);
        const pogodak = unos.value === tajna;
        if (pogodak || potroseno === brojPokusaja) {
            zavrsi(pogodak);
        } else {
            poruka.classList.add("rezultat");
            poruka.textContent = "Na mjestu: " + rezultat.naMjestu + " · Van mjesta: " + rezultat.vanMjesta;
            rok = Date.now() + sekunde * 1000;
            pripremiUnos();
        }
    }

    postavke.addEventListener("submit", zapocni);
    element("potez").addEventListener("submit", posalji);
    joker.addEventListener("click", function () {
        if (!aktivna || joker.disabled) {
            return;
        }
        if (Date.now() >= rok) {
            odbrojavaj();
            return;
        }
        rok += 10000;
        joker.disabled = true;
        element("opisJokera").textContent = "0 jokera · Iskorišten";
        dodajRed("★", "Joker +10 s", "–", "–");
        prikaziVrijeme();
        unos.focus();
    });
}
pokreniIgru();

function vratiNaPocetak() {
    element("partija").hidden = true;
    element("pocetak").hidden = false;
    postavke.querySelector("input:checked").focus();
}

element("ponovo").addEventListener("click", vratiNaPocetak);

// Ekranska tastatura koristi isto polje kao fizička tastatura.
for (const cifra of "1234567890") {
    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.textContent = cifra;
    dugme.addEventListener("click", function () {
        if (unos.value.length < duzina) {
            unos.value += cifra;
        }
        poruka.textContent = "";
    });
    element("tastatura").appendChild(dugme);
}

element("obrisi").addEventListener("click", function () {
    unos.value = unos.value.slice(0, -1);
    poruka.textContent = "";
});

unos.addEventListener("input", function () {
    poruka.textContent = "";
});

element("pomoc").addEventListener("click", function () {
    element("pravila").showModal();
});
element("rezultati").addEventListener("click", function () {
    element("statistika").showModal();
});
element("tema").addEventListener("click", function () {
    const tamna = document.documentElement.classList.toggle("tamna");
    element("tema").setAttribute("aria-pressed", tamna);
});
