import { CustomSelect } from "@/components/custom-select";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const english = ["Language","Home","News","Events","Tickets","Lost & Found","SRC","History","Documents","Sign in","Sign out","Email address","Password","Create an account","Campus","Select your campus","Loading…","Open document","Submit ticket","Your submissions","Campus events","Meet your SRC","Post an item","Read","Nothing here yet."] as const;
type Message = (typeof english)[number];

const languages = [
  { code: "en", name: "English", messages: english },
  { code: "af", name: "Afrikaans", messages: ["Taal","Tuis","Nuus","Geleenthede","Kaartjies","Verlore en gevind","SVR","Geskiedenis","Dokumente","Meld aan","Meld af","E-posadres","Wagwoord","Skep ’n rekening","Kampus","Kies jou kampus","Laai tans…","Maak dokument oop","Dien ’n versoek in","Jou versoeke","Kampusgeleenthede","Ontmoet jou SVR","Plaas ’n item","Lees","Hier is nog niks nie."] },
  { code: "nr", name: "isiNdebele", messages: ["Ilimi","Ikhaya","Iindaba","Izehlakalo","Amathikithi","Okulahlekileko nokutholakeleko","I-SRC","Umlando","Imitlolo","Ngena","Phuma","I-adresi ye-imeyili","Iphasiwedi","Vula i-akhawundi","Ikhampasi","Khetha ikhampasi yakho","Iyalayitjha…","Vula umtlolo","Thumela ithikithi","Iinthunyelweko zakho","Izehlakalo zekhampasi","Hlangana ne-SRC yakho","Thumela into","Funda","Akukho litho la okwamanje."] },
  { code: "xh", name: "isiXhosa", messages: ["Ulwimi","Ikhaya","Iindaba","Iziganeko","Amatikiti","Izinto ezilahlekileyo nezifunyenweyo","I-SRC","Imbali","Amaxwebhu","Ngena","Phuma","Idilesi ye-imeyile","Igama lokugqitha","Yenza iakhawunti","Ikhampasi","Khetha ikhampasi yakho","Iyalayisha…","Vula uxwebhu","Thumela itikiti","Izicelo zakho","Iziganeko zasekhampasini","Dibana ne-SRC yakho","Thumela into","Funda","Akukho nto apha okwangoku."] },
  { code: "zu", name: "isiZulu", messages: ["Ulimi","Ikhaya","Izindaba","Imicimbi","Amathikithi","Okulahlekile nokutholakele","I-SRC","Umlando","Imibhalo","Ngena","Phuma","Ikheli le-imeyili","Iphasiwedi","Dala i-akhawunti","Ikhampasi","Khetha ikhampasi yakho","Iyalayisha…","Vula umbhalo","Thumela ithikithi","Izicelo zakho","Imicimbi yasekhampasi","Hlangana ne-SRC yakho","Thumela into","Funda","Akukho lutho lapha okwamanje."] },
  { code: "nso", name: "Sepedi", messages: ["Polelo","Gae","Ditaba","Ditiragalo","Dithikithi","Tše di timetšego le tše di hweditšwego","SRC","Histori","Ditokomane","Tsena","Tšwa","Aterese ya imeile","Phasewete","Hlama akhaonto","Khamphase","Kgetha khamphase ya gago","E a laetša…","Bula tokomane","Romela thikithi","Dikgopelo tša gago","Ditiragalo tša khamphase","Kopana le SRC ya gago","Romela selo","Bala","Ga go na selo mo ga bjale."] },
  { code: "st", name: "Sesotho", messages: ["Puo","Lehae","Litaba","Liketsahalo","Litekete","Tse lahlehileng le tse fumanoeng","SRC","Nalane","Litokomane","Kena","Tsoa","Aterese ea imeile","Phasewete","Iketsetse akhaonto","Khamphase","Khetha khamphase ea hao","Ea kenya…","Bula tokomane","Romela tekete","Likopo tsa hao","Liketsahalo tsa khamphase","Kopana le SRC ea hao","Romela ntho","Bala","Ha ho letho mona hajoale."] },
  { code: "tn", name: "Setswana", messages: ["Puo","Gae","Dikgang","Ditiragalo","Dithekete","Tse di latlhegileng le tse di bonweng","SRC","Hisitori","Ditokomane","Tsena","Tswa","Aterese ya imeile","Khunololamoraba","Dira akhaonto","Khamphase","Tlhopha khamphase ya gago","E a laisa…","Bula tokomane","Romela thekete","Dikopo tsa gago","Ditiragalo tsa khamphase","Kopana le SRC ya gago","Romela selo","Buisa","Ga go na sepe fa jaanong."] },
  { code: "ss", name: "siSwati", messages: ["Lulwimi","Likhaya","Tindzaba","Imicimbi","Emathikithi","Lokulahlekile nalokutfolakele","I-SRC","Umlandvo","Imibhalo","Ngena","Phuma","Likheli le-imeyili","Iphasiwedi","Yakha i-akhawunti","Ikhempasi","Khetsa ikhempasi yakho","Iyalayisha…","Vula umbhalo","Tfumela lithikithi","Ticelo takho","Imicimbi yasekhempasi","Hlangana ne-SRC yakho","Tfumela intfo","Fundza","Kute lutfo lapha nyalo."] },
  { code: "ve", name: "Tshivenḓa", messages: ["Luambo","Hayani","Mafhungo","Zwiitea","Thikhithi","Zwo xelaho na zwo wanalaho","SRC","Ḓivhazwakale","Maṅwalo","Dzhena","Bva","Ḓiresi ya imeiḽi","Phasiwede","Vhumbani akhaunthu","Khemphasi","Nangani khemphasi yaṋu","I khou ḓadza…","Vulani ḽiṅwalo","Rumelani thikhithi","Khumbelo dzaṋu","Zwiitea zwa khemphasi","Ṱanganani na SRC yaṋu","Rumelani tshithu","Vhalani","A hu na tshithu hafha zwino."] },
  { code: "ts", name: "Xitsonga", messages: ["Ririmi","Ekaya","Mahungu","Swiendlakalo","Mathikithi","Leswi lahlekeke ni leswi kumekeke","SRC","Matimu","Matsalwa","Nghena","Huma","Adirese ya imeyili","Phasiwedi","Endla akhawunti","Khamphase","Hlawula khamphase ya wena","Swa layicha…","Pfula tsalwa","Rhumela thikithi","Swikombelo swa wena","Swiendlakalo swa khamphase","Hlangana na SRC ya wena","Rhumela xilo","Hlaya","A ku na xilo laha sweswi."] },
] as const;

type Language = (typeof languages)[number];
const defaultLanguage = languages[0];
const storageKey = "ybmm-language";
const messageIndex = new Map<string, number>(english.map((message, index) => [message, index]));
const LanguageContext = createContext({
  language: defaultLanguage as Language,
  selectLanguage: (_code: string) => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(defaultLanguage);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setLanguage(languages.find(item => item.code === saved) ?? defaultLanguage);
    } catch {
      // The selector still works when browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language.code;
  }, [language]);

  function selectLanguage(code: string) {
    const selected = languages.find(item => item.code === code);
    if (!selected) return;
    setLanguage(selected);
    try { localStorage.setItem(storageKey, code); } catch { /* keep the current selection */ }
  }

  return <LanguageContext.Provider value={{ language, selectLanguage }}>{children}</LanguageContext.Provider>;
}

export function useTranslation() {
  const { language } = useContext(LanguageContext);
  return (message: string) => {
    const index = messageIndex.get(message as Message);
    return index === undefined ? message : language.messages[index] ?? message;
  };
}

export function LanguageSelect() {
  const { language, selectLanguage } = useContext(LanguageContext);
  const t = useTranslation();
  return <CustomSelect
    aria-label={t("Language")}
    className="w-auto max-w-32 shrink-0 rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-medium text-foreground"
    value={language.code}
    onValueChange={selectLanguage}
    options={languages.map(item => ({ value: item.code, label: item.name, lang: item.code }))}
  />;
}
