// server.ts
import "dotenv/config";
import express2 from "express";
import crypto5 from "node:crypto";
import fs4 from "node:fs";
import path4 from "node:path";

// server/createApp.ts
import crypto4 from "node:crypto";
import fs3 from "node:fs";
import path3 from "node:path";
import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";

// server/carteGriseRoutes.ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// src/data/moroccoData.ts
var MOROCCO_PREFECTURES = [
  { code: 1, name: "Rabat", region: "Rabat-Sal\xE9-K\xE9nitra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 2, name: "Sal\xE9", region: "Rabat-Sal\xE9-K\xE9nitra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 3, name: "Sal\xE9-Jdida", region: "Rabat-Sal\xE9-K\xE9nitra", verificationStatus: "unverified", source: "Divergence tables secondaires" },
  { code: 4, name: "Skhirate-T\xE9mara", region: "Rabat-Sal\xE9-K\xE9nitra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 5, name: "Kh\xE9misset", region: "Rabat-Sal\xE9-K\xE9nitra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 6, name: "Casablanca-Anfa", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 7, name: "A\xEFn Seba\xE2-Hay Mohammadi", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 8, name: "Hay Hassani", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 9, name: "Ben M\u2019Sik", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 10, name: "Moulay Rachid", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 11, name: "Al Fida-Mers Sultan", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 12, name: "M\xE9chouar Casablanca", region: "Casablanca-Settat", verificationStatus: "unverified", source: "\xC0 valider annexe NARSA" },
  { code: 13, name: "Sidi Bernoussi", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 14, name: "Mohamm\xE9dia", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 15, name: "F\xE8s-Jdid", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 16, name: "F\xE8s-M\xE9dina", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 17, name: "Zouagha-Moulay Yacoub", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 18, name: "S\xE9frou", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 19, name: "Boulemane", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 20, name: "Mekn\xE8s", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 21, name: "Mekn\xE8s (Al Isma\xEFlia)", region: "F\xE8s-Mekn\xE8s", verificationStatus: "unverified", source: "\xC0 valider annexe NARSA" },
  { code: 22, name: "El Hajeb", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 23, name: "Ifrane", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 24, name: "Kh\xE9nifra", region: "B\xE9ni Mellal-Kh\xE9nifra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 25, name: "Errachidia", region: "Dr\xE2a-Tafilalet", verificationStatus: "unverified", source: "\xC0 valider BO / NARSA" },
  { code: 26, name: "Marrakech-M\xE9nara", region: "Marrakech-Safi", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 27, name: "Marrakech-M\xE9dina", region: "Marrakech-Safi", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 28, name: "Sidi Youssef Ben Ali", region: "Marrakech-Safi", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 29, name: "Al Haouz", region: "Marrakech-Safi", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 30, name: "Chichaoua", region: "Marrakech-Safi", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 31, name: "El Kel\xE2a des Sraghna", region: "Marrakech-Safi", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 32, name: "Essaouira", region: "Marrakech-Safi", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 33, name: "Agadir-Ida-Outanane", region: "Souss-Massa", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 34, name: "Inezgane-A\xEFt Melloul", region: "Souss-Massa", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 35, name: "Chtouka-A\xEFt Baha", region: "Souss-Massa", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 36, name: "Taroudannt", region: "Souss-Massa", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 37, name: "Tiznit", region: "Souss-Massa", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 38, name: "Ouarzazate", region: "Dr\xE2a-Tafilalet", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 39, name: "Zagora", region: "Dr\xE2a-Tafilalet", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 40, name: "Tanger-Asilah", region: "Tanger-T\xE9touan-Al Hoce\xEFma", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 41, name: "Fahs-Anjra", region: "Tanger-T\xE9touan-Al Hoce\xEFma", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 42, name: "Larache", region: "Tanger-T\xE9touan-Al Hoce\xEFma", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 43, name: "Chefchaouen", region: "Tanger-T\xE9touan-Al Hoce\xEFma", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 44, name: "T\xE9touan", region: "Tanger-T\xE9touan-Al Hoce\xEFma", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 45, name: "Al Hoce\xEFma", region: "Tanger-T\xE9touan-Al Hoce\xEFma", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 46, name: "Taza", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 47, name: "Taounate", region: "F\xE8s-Mekn\xE8s", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 48, name: "Oujda-Angad", region: "L\u2019Oriental", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 49, name: "Berkane", region: "L\u2019Oriental", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 50, name: "Nador", region: "L\u2019Oriental", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 51, name: "Taourirt", region: "L\u2019Oriental", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 52, name: "Jerada", region: "L\u2019Oriental", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 53, name: "Figuig", region: "L\u2019Oriental", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 54, name: "Safi", region: "Marrakech-Safi", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 55, name: "El Jadida", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 56, name: "Settat", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 57, name: "Khouribga / Sidi Bennour", region: "B\xE9ni Mellal / Casa-Settat", verificationStatus: "unverified", source: "Divergence tables secondaires" },
  { code: 58, name: "Benslimane / Youssoufia", region: "Casablanca-Settat", verificationStatus: "unverified", source: "Divergence tables secondaires" },
  { code: 59, name: "K\xE9nitra (v\xE9rif. Rehamna)", region: "Rabat-Sal\xE9-K\xE9nitra", verificationStatus: "unverified", source: "Divergence tables secondaires" },
  { code: 61, name: "B\xE9ni Mellal", region: "B\xE9ni Mellal-Kh\xE9nifra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 62, name: "Azilal", region: "B\xE9ni Mellal-Kh\xE9nifra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 63, name: "Es-Semara", region: "La\xE2youne-Sakia El Hamra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 64, name: "Guelmim", region: "Guelmim-Oued Noun", verificationStatus: "unverified", source: "\xC0 valider BO / NARSA" },
  { code: 65, name: "Tan-Tan", region: "Guelmim-Oued Noun", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 66, name: "Tata", region: "Souss-Massa", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 67, name: "Assa-Zag", region: "Guelmim-Oued Noun", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 68, name: "La\xE2youne", region: "La\xE2youne-Sakia El Hamra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 69, name: "Boujdour", region: "La\xE2youne-Sakia El Hamra", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 70, name: "Oued Ed-Dahab (Dakhla)", region: "Dakhla-Oued Ed-Dahab", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 71, name: "Aousserd", region: "Dakhla-Oued Ed-Dahab", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 72, name: "Casablanca \u2014 A\xEFn Chock", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 73, name: "Nouaceur", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 74, name: "M\xE9diouna", region: "Casablanca-Settat", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 75, name: "M\u2019diq-Fnideq", region: "Tanger-T\xE9touan-Al Hoce\xEFma", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 76, name: "Driouch", region: "L\u2019Oriental", verificationStatus: "verified", source: "Registres publics concordants" },
  { code: 77, name: "Guercif", region: "L\u2019Oriental", verificationStatus: "unverified", source: "Divergence tables secondaires" },
  { code: 81, name: "Berrechid", region: "Casablanca-Settat", verificationStatus: "unverified", source: "\xC0 valider annexe NARSA" },
  { code: 82, name: "Sidi Slimane", region: "Rabat-Sal\xE9-K\xE9nitra", verificationStatus: "unverified", source: "\xC0 valider annexe NARSA" },
  { code: 83, name: "Midelt", region: "Dr\xE2a-Tafilalet", verificationStatus: "unverified", source: "\xC0 valider annexe NARSA" },
  { code: 85, name: "Tinghir", region: "Dr\xE2a-Tafilalet", verificationStatus: "unverified", source: "\xC0 valider annexe NARSA" },
  { code: 86, name: "Ouezzane", region: "Tanger-T\xE9touan-Al Hoce\xEFma", verificationStatus: "unverified", source: "\xC0 valider annexe NARSA" }
];

// src/data/moroccoGeoPaths.ts
var MOROCCO_MAP_SOURCE = {
  provider: "geoBoundaries Open (MAR ADM1)",
  license: "CC-BY 4.0",
  projection: "EPSG:3857 (Mercator normalis\xE9e)",
  crsSource: "EPSG:4326 (WGS 84)",
  bounds: {
    minLon: -17.1048,
    maxLon: -0.9984,
    minLat: 20.7698,
    maxLat: 35.9224
  },
  viewBox: { width: 460, height: 492 },
  retrievedAt: "2026-12-28"
};
var MOROCCO_GEO_PATHS = {
  "laayoune-sakia-el-hamra": {
    "iso": "MA-11",
    "sourceName": "La\xE2youne-Sakia El Hamra",
    "shapeId": "70788906B89532291078161",
    "svgPath": "M158.5,260.0L157.3,258.1L149.5,261.9L126.8,266.1L123.7,272.0L120.7,273.8L109.8,302.4L99.1,310.2L93.7,311.5L91.9,314.3L87.1,317.1L85.2,320.4L85.2,324.6L76.5,344.9L76.5,356.2L74.5,362.9L77.6,366.6L85.1,370.7L96.5,368.7L106.8,371.4L121.9,367.4L135.4,371.6L144.6,370.0L151.7,371.6L151.6,324.1L240.2,324.1L240.2,290.4L234.7,289.0L223.7,280.3L216.9,282.4L211.1,278.4L208.5,274.7L205.2,275.4L198.2,270.2L173.2,272.4L165.3,270.3L162.7,268.5L158.5,260.0Z",
    "labelX": 151.4,
    "labelY": 314.7
  },
  "tanger-tetouan-al-hoceima": {
    "iso": "MA-01",
    "sourceName": "Tangier-Tetouan-Al Hoceima",
    "shapeId": "70788906B66040098455254",
    "svgPath": "M304.6,46.0L308.4,45.6L316.7,48.3L317.0,54.7L322.0,55.1L323.6,57.8L326.4,58.8L326.3,61.1L330.2,61.8L332.8,59.4L332.9,54.5L337.1,52.5L343.2,51.2L343.6,54.2L345.0,55.2L352.7,56.8L357.6,52.4L360.4,54.4L363.3,51.7L368.8,50.4L369.5,40.4L366.1,37.6L354.8,41.3L343.5,38.4L331.2,28.1L330.4,23.7L328.7,22.7L328.5,17.7L327.0,16.0L322.0,18.9L318.6,19.0L316.9,20.8L313.0,20.4L304.6,46.0Z",
    "labelX": 333,
    "labelY": 41.2
  },
  "oriental": {
    "iso": "MA-02",
    "sourceName": "Oriental",
    "shapeId": "70788906B40056535803135",
    "svgPath": "M369.0,49.7L370.8,51.2L374.7,51.2L375.1,55.8L373.8,58.0L370.3,58.4L371.0,60.8L368.2,64.0L368.6,67.5L366.4,68.7L367.0,71.1L369.1,71.6L368.9,78.1L367.1,79.2L365.3,86.8L361.0,89.1L362.0,89.9L361.3,92.4L365.3,93.9L367.6,92.1L368.6,94.0L369.7,92.5L368.0,91.3L369.5,89.3L373.5,86.6L377.7,81.4L382.8,85.5L389.6,85.8L390.0,86.9L384.0,93.8L393.5,103.9L390.0,106.6L381.8,108.3L375.5,106.8L372.7,109.4L363.8,121.6L369.0,130.9L369.2,133.7L370.8,133.5L370.8,135.4L375.3,135.5L373.6,137.4L374.5,138.3L377.2,137.1L382.0,138.4L385.7,136.2L383.8,138.8L383.6,142.6L385.7,147.6L387.8,146.7L384.1,150.7L395.6,148.2L392.7,140.8L394.2,138.2L417.0,136.0L428.5,138.8L437.9,139.3L439.9,138.2L438.9,136.4L436.0,136.5L437.6,135.3L437.3,131.4L438.6,129.0L440.7,128.7L444.0,125.4L433.8,118.4L429.5,111.5L431.0,111.0L431.4,108.0L426.1,101.2L428.2,91.0L426.6,88.6L424.3,87.9L426.1,85.6L425.4,82.5L426.7,75.0L425.2,68.5L423.2,65.7L425.7,62.6L421.3,58.5L424.3,54.4L420.3,52.4L418.1,50.0L418.1,48.2L416.2,48.5L409.6,42.3L406.1,41.3L403.6,43.2L400.8,43.3L394.7,39.2L397.6,42.5L394.0,41.8L392.7,37.9L394.6,39.2L393.0,36.9L391.7,36.9L391.5,31.8L388.6,37.0L381.9,40.1L375.6,38.9L372.8,36.8L370.9,37.2L368.9,39.6L369.0,49.7Z",
    "labelX": 399.7,
    "labelY": 93
  },
  "draa-tafilalet": {
    "iso": "MA-08",
    "sourceName": "Dr\xE2a-Tafilalet",
    "shapeId": "70788906B26242154300952",
    "svgPath": "M363.8,122.6L358.5,122.4L351.5,113.9L343.8,113.0L342.2,107.1L337.2,107.9L336.2,110.8L329.4,116.3L328.2,125.5L327.1,125.2L326.8,127.1L323.4,127.5L325.8,134.9L322.7,134.2L315.2,137.6L314.1,142.2L316.3,143.6L315.9,146.2L313.2,147.3L311.6,149.9L294.3,158.5L292.5,158.3L291.6,162.0L284.3,162.4L283.5,160.8L281.1,161.5L279.6,159.6L276.4,163.0L269.0,165.3L264.7,168.9L265.0,177.2L267.8,177.1L265.7,180.9L269.4,181.3L270.8,187.0L266.3,189.9L266.5,192.1L267.8,191.3L269.1,195.1L267.9,197.2L274.7,197.9L276.5,200.5L276.7,197.2L280.3,192.1L287.6,193.5L288.2,189.7L289.5,190.7L293.6,189.5L297.5,194.0L295.4,196.7L298.1,199.8L298.4,202.9L301.7,202.8L299.6,204.6L300.7,211.5L299.2,217.0L309.4,217.1L316.4,215.5L318.4,216.4L317.8,218.5L319.4,217.8L322.6,219.7L328.8,210.8L330.1,206.9L339.3,199.4L348.1,195.0L355.7,187.5L360.3,185.7L369.1,185.6L373.1,183.4L374.1,180.8L373.3,177.5L376.0,175.0L376.6,172.5L373.8,167.6L373.7,170.3L372.2,167.4L370.2,169.7L369.9,163.8L370.9,161.7L373.6,160.6L373.1,153.2L384.1,150.7L387.8,146.7L385.7,147.6L383.6,142.6L383.8,138.8L385.7,136.2L382.0,138.4L377.2,137.1L374.5,138.3L373.6,137.4L375.3,135.5L370.8,135.4L370.8,133.5L369.2,133.7L366.3,124.9L363.8,122.6Z",
    "labelX": 328.4,
    "labelY": 166.3
  },
  "souss-massa": {
    "iso": "MA-09",
    "sourceName": "Souss-Massa",
    "shapeId": "70788906B1820144472977",
    "svgPath": "M265.1,168.7L262.6,167.7L257.6,175.7L254.3,174.8L247.7,177.1L240.4,175.9L238.2,178.7L236.0,173.7L231.7,176.3L231.5,178.3L224.8,179.0L222.5,176.3L219.6,177.9L216.9,176.5L214.4,179.1L212.4,179.3L210.9,175.1L209.6,174.8L210.0,178.5L207.7,184.4L212.7,187.0L215.3,192.5L213.6,201.0L209.3,209.6L204.6,214.8L204.8,218.4L207.7,217.2L208.0,220.9L212.5,220.0L213.8,222.1L214.0,220.0L215.5,221.0L216.4,219.4L218.1,221.4L218.3,220.3L220.1,221.1L222.6,218.8L225.6,220.4L229.1,229.0L226.8,232.7L225.8,232.7L226.7,231.5L224.8,232.1L226.6,238.7L225.9,240.5L227.8,242.5L231.3,242.9L240.2,255.1L240.2,242.9L246.6,239.8L263.6,226.5L267.6,225.0L268.1,223.1L274.2,222.8L280.5,218.3L290.8,220.1L292.6,218.6L297.1,218.4L300.3,214.5L299.6,204.6L301.7,202.8L298.4,202.9L298.1,199.8L295.4,196.7L297.5,194.0L293.6,189.5L289.5,190.7L288.2,189.7L287.6,193.5L280.3,192.1L276.7,197.2L276.5,200.5L274.7,197.9L267.9,197.2L269.1,195.1L267.8,191.3L266.5,192.1L266.3,189.9L270.8,187.0L269.4,181.3L265.7,180.9L267.8,177.1L265.0,177.2L265.1,168.7Z",
    "labelX": 249.1,
    "labelY": 205.9
  },
  "guelmim-oued-noun": {
    "iso": "MA-10",
    "sourceName": "Guelmim-Oued Noun",
    "shapeId": "70788906B64069740334949",
    "svgPath": "M240.2,290.4L240.2,255.1L231.3,242.9L227.8,242.5L225.9,240.5L226.6,238.7L224.8,232.1L226.7,231.5L225.8,232.7L226.8,232.7L229.1,228.6L227.2,222.5L224.0,219.1L221.6,219.0L220.1,221.1L218.3,220.3L218.1,221.4L216.4,219.4L215.5,221.0L214.0,220.0L214.4,222.0L212.5,220.0L208.9,221.4L207.1,219.6L207.7,217.2L205.0,218.8L204.5,215.0L199.0,224.8L191.3,233.3L176.3,242.1L164.8,255.2L157.4,258.2L162.7,268.5L165.3,270.3L173.2,272.4L198.2,270.2L205.2,275.4L208.5,274.7L211.1,278.4L216.9,282.4L223.7,280.3L234.7,289.0L240.2,290.4Z",
    "labelX": 206.1,
    "labelY": 254
  },
  "casablanca-settat": {
    "iso": "MA-06",
    "sourceName": "Casablanca-Settat",
    "shapeId": "70788906B33851053053385",
    "svgPath": "M229.8,119.0L231.9,120.5L230.9,122.6L233.2,125.3L240.3,125.6L243.1,132.4L254.8,125.9L256.5,123.7L256.0,120.4L258.0,116.1L260.4,120.0L265.5,123.1L267.9,127.0L274.5,127.1L275.5,129.0L281.0,131.7L283.4,130.0L284.7,126.0L284.9,121.7L283.0,119.7L284.3,111.9L286.0,110.5L288.0,103.8L289.8,102.6L289.1,95.0L291.0,93.0L286.5,91.6L285.6,92.9L282.9,84.8L281.2,83.7L278.5,84.6L270.3,90.5L267.2,90.7L250.0,98.5L246.1,102.2L244.0,102.0L238.2,110.9L229.8,119.0Z",
    "labelX": 263.9,
    "labelY": 109.9
  },
  "marrakech-safi": {
    "iso": "MA-07",
    "sourceName": "Marrakech-Safi",
    "shapeId": "70788906B60308563647099",
    "svgPath": "M279.6,159.6L281.0,155.5L279.4,155.5L276.0,151.3L277.5,149.2L283.2,149.2L284.5,147.3L281.4,140.3L281.4,131.5L275.6,129.0L274.5,127.1L267.9,127.0L265.5,123.1L260.4,120.0L258.0,116.1L256.0,120.4L256.5,123.7L254.8,125.9L243.1,132.4L240.3,125.6L233.2,125.3L230.9,122.6L231.9,120.5L229.8,119.0L223.8,124.7L225.2,126.7L223.7,130.3L224.7,135.3L222.2,140.7L213.4,151.1L213.1,154.1L209.2,160.1L210.2,162.7L209.4,174.0L213.1,179.5L216.9,176.5L219.6,177.9L222.5,176.3L224.8,179.0L230.8,178.5L231.7,176.3L236.0,173.7L238.2,178.7L240.4,175.9L247.7,177.1L254.3,174.8L257.6,175.7L262.6,167.7L265.6,168.8L269.0,165.3L276.4,163.0L279.6,159.6Z",
    "labelX": 245.8,
    "labelY": 150.8
  },
  "dakhla-oued-ed-dahab": {
    "iso": "MA-12",
    "sourceName": "Dakhla-Oued Ed-Dahab",
    "shapeId": "70788906B40522022577718",
    "svgPath": "M74.5,362.9L71.6,366.7L66.0,370.0L56.1,381.6L50.5,385.1L45.2,393.0L47.0,392.6L49.5,386.8L52.2,385.5L52.0,388.1L53.1,388.0L46.0,397.0L45.9,399.6L40.1,408.7L41.4,411.9L37.7,414.5L35.8,423.9L33.7,426.1L32.2,431.2L29.0,432.8L27.3,432.1L25.1,434.1L19.9,445.5L16.0,473.5L17.5,475.6L17.0,471.5L20.2,459.6L125.1,459.5L122.8,425.1L121.1,418.8L125.1,411.1L136.5,403.3L141.9,402.6L151.6,398.6L151.7,371.6L144.6,370.0L135.4,371.6L121.9,367.4L106.8,371.4L96.5,368.7L85.1,370.7L77.6,366.6L74.5,362.9Z",
    "labelX": 85.9,
    "labelY": 415.3
  },
  "rabat-sale-kenitra": {
    "iso": "MA-04",
    "sourceName": "Rabat-Sal\xE9-Kenitra",
    "shapeId": "70788906B15955360211262",
    "svgPath": "M304.6,46.0L303.1,50.3L304.5,51.4L303.6,52.2L303.0,50.4L289.2,77.5L281.2,83.7L283.4,85.7L285.6,92.9L286.5,91.6L291.0,93.0L289.1,95.0L289.9,103.1L296.7,105.5L300.9,102.1L300.1,100.0L301.7,94.9L305.8,96.3L305.4,99.1L309.2,100.5L317.1,99.6L316.0,98.7L316.8,95.1L315.8,94.6L316.9,93.8L316.3,90.9L318.7,85.2L316.3,82.5L317.7,80.1L314.3,74.5L316.6,71.6L317.3,73.1L319.0,72.8L318.9,74.5L322.2,74.9L323.5,73.2L325.2,73.6L326.5,70.2L323.6,66.3L327.2,65.1L329.3,61.8L326.3,61.1L326.4,58.8L323.6,57.8L322.0,55.1L318.7,55.7L316.5,54.2L316.7,48.3L308.4,45.6L304.6,46.0Z",
    "labelX": 305.4,
    "labelY": 76.1
  },
  "fes-meknes": {
    "iso": "MA-03",
    "sourceName": "Fez-Meknes",
    "shapeId": "70788906B83815134303720",
    "svgPath": "M329.3,61.8L327.2,65.1L323.6,66.3L326.5,70.2L325.2,73.6L323.5,73.2L322.2,74.9L318.9,74.5L319.0,72.8L317.3,73.1L316.6,71.6L314.2,75.0L317.7,80.1L316.2,82.3L318.7,85.2L316.3,90.9L316.9,93.8L315.8,94.6L317.8,97.0L322.2,97.9L324.2,99.9L325.8,105.0L330.2,104.9L328.9,107.6L331.3,112.6L330.4,114.6L333.9,113.1L337.2,107.9L342.2,107.1L343.8,113.0L351.5,113.9L358.5,122.4L362.7,122.8L374.8,107.2L381.8,108.3L390.0,106.6L393.3,104.6L390.8,100.1L384.0,93.8L390.0,86.9L389.6,85.8L382.8,85.5L377.1,81.2L373.5,86.6L368.0,91.3L369.7,92.5L368.6,94.0L367.6,92.1L365.3,93.9L361.3,92.4L362.0,89.9L361.0,89.1L365.3,86.8L367.1,79.2L368.9,78.1L369.1,71.6L367.0,71.1L366.4,68.7L368.6,67.5L368.2,64.0L371.0,60.8L370.3,58.3L373.8,58.0L375.1,55.8L374.7,51.2L370.8,51.2L369.0,49.7L363.3,51.7L360.4,54.4L357.6,52.4L352.7,56.8L345.0,55.2L343.6,54.2L343.2,51.2L340.7,51.5L333.6,53.9L332.4,60.4L329.3,61.8Z",
    "labelX": 351.2,
    "labelY": 86.1
  },
  "beni-mellal-khenifra": {
    "iso": "MA-05",
    "sourceName": "B\xE9ni Mellal-Kh\xE9nifra",
    "shapeId": "70788906B63032885328780",
    "svgPath": "M330.9,114.3L328.9,107.6L330.2,104.9L325.8,105.0L324.2,99.9L322.2,97.9L317.8,97.0L316.8,95.3L316.0,98.7L317.1,99.6L315.7,100.5L305.7,99.3L305.8,96.3L301.7,94.9L300.1,100.0L300.9,102.1L297.0,105.5L293.4,103.5L288.5,103.3L286.0,110.5L284.3,111.9L283.0,119.7L284.9,121.7L284.7,126.0L283.4,130.0L281.0,131.7L281.4,140.3L284.5,147.3L283.2,149.2L278.4,148.8L276.1,150.7L279.4,155.5L281.0,155.5L279.6,159.6L281.1,161.5L283.5,160.8L284.3,162.4L291.6,162.0L292.5,158.3L294.3,158.5L310.6,150.5L315.9,146.2L316.3,143.6L314.1,142.2L314.7,138.3L319.6,135.0L325.8,134.9L323.4,127.5L326.8,127.1L327.1,125.2L328.2,125.5L329.4,116.3L330.9,114.3Z",
    "labelX": 303.1,
    "labelY": 127.3
  }
};

// src/data/regulatoryData.ts
var REGULATORY_VERSION = "2026.08-v1.0";
var MOROCCO_REGIONS_12 = [
  {
    id: "tanger-tetouan-al-hoceima",
    name: "Tanger-T\xE9touan-Al Hoce\xEFma",
    nameAr: "\u0637\u0646\u062C\u0629 - \u062A\u0637\u0648\u0627\u0646 - \u0627\u0644\u062D\u0633\u064A\u0645\u0629",
    capital: "Tanger-Asilah",
    prefectureCode: 40,
    codeRangeNote: "40 Tanger-Asilah \xB7 44 T\xE9touan \xB7 45 Al Hoce\xEFma",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "Validation finale annexe NARSA / BO requise avant prod.",
    sampleNumber: "12450",
    sampleArabic: "\u0623",
    sampleLatin: "A",
    svgPath: "M262,22 L292,24 L318,40 L312,68 L280,74 L256,56 Z",
    labelX: 286,
    labelY: 50,
    calloutSide: "left",
    calloutY: 42
  },
  {
    id: "oriental",
    name: "L\u2019Oriental",
    nameAr: "\u0627\u0644\u0634\u0631\u0642",
    capital: "Oujda-Angad",
    prefectureCode: 48,
    codeRangeNote: "48 Oujda-Angad \xB7 49 Berkane \xB7 50 Nador",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "Code 48 confirm\xE9 pour Oujda-Angad (si\xE8ge r\xE9gional).",
    sampleNumber: "48120",
    sampleArabic: "\u0623",
    sampleLatin: "A",
    svgPath: "M318,40 L368,46 L382,118 L340,136 L316,104 L312,68 Z",
    labelX: 348,
    labelY: 88,
    calloutSide: "right",
    calloutY: 64
  },
  {
    id: "rabat-sale-kenitra",
    name: "Rabat-Sal\xE9-K\xE9nitra",
    nameAr: "\u0627\u0644\u0631\u0628\u0627\u0637 - \u0633\u0644\u0627 - \u0627\u0644\u0642\u0646\u064A\u0637\u0631\u0629",
    capital: "Rabat",
    prefectureCode: 1,
    codeRangeNote: "1 Rabat \xB7 2 Sal\xE9 \xB7 4 Skhirate-T\xE9mara",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "Code 1 attribu\xE9 \xE0 la Pr\xE9fecture de Rabat.",
    sampleNumber: "20418",
    sampleArabic: "\u0628",
    sampleLatin: "B",
    svgPath: "M256,56 L280,74 L276,108 L236,118 L224,98 L244,70 Z",
    labelX: 256,
    labelY: 92,
    calloutSide: "left",
    calloutY: 112
  },
  {
    id: "fes-meknes",
    name: "F\xE8s-Mekn\xE8s",
    nameAr: "\u0641\u0627\u0633 - \u0645\u0643\u0646\u0627\u0633",
    capital: "F\xE8s",
    prefectureCode: 15,
    codeRangeNote: "15 F\xE8s-Jdid \xB7 16 F\xE8s-M\xE9dina \xB7 20 Mekn\xE8s",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "15\u201317 F\xE8s (arrondissements) ; 20\u201321 Mekn\xE8s.",
    sampleNumber: "35812",
    sampleArabic: "\u062F",
    sampleLatin: "D",
    svgPath: "M280,74 L312,68 L316,104 L340,136 L292,150 L276,108 Z",
    labelX: 304,
    labelY: 114,
    calloutSide: "right",
    calloutY: 142
  },
  {
    id: "casablanca-settat",
    name: "Casablanca-Settat",
    nameAr: "\u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 - \u0633\u0637\u0627\u062A",
    capital: "Casablanca-Anfa",
    prefectureCode: 6,
    codeRangeNote: "6 \xE0 13 & 72 Casablanca \xB7 56 Settat",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "6 = Casablanca-Anfa ; v\xE9rifiez l\u2019arrondissement sur la Carte Grise.",
    sampleNumber: "77504",
    sampleArabic: "\u0635",
    sampleLatin: "C",
    svgPath: "M224,98 L236,118 L276,108 L268,146 L216,154 L198,132 Z",
    labelX: 235,
    labelY: 132,
    calloutSide: "left",
    calloutY: 184
  },
  {
    id: "beni-mellal-khenifra",
    name: "B\xE9ni Mellal-Kh\xE9nifra",
    nameAr: "\u0628\u0646\u064A \u0645\u0644\u0627\u0644 - \u062E\u0646\u064A\u0641\u0631\u0629",
    capital: "B\xE9ni Mellal",
    prefectureCode: 61,
    codeRangeNote: "61 B\xE9ni Mellal \xB7 24 Kh\xE9nifra \xB7 62 Azilal",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "Code 61 corrobor\xE9 pour B\xE9ni Mellal.",
    sampleNumber: "19340",
    sampleArabic: "\u0647\u0640",
    sampleLatin: "H",
    svgPath: "M276,108 L292,150 L268,176 L246,162 L268,146 Z",
    labelX: 274,
    labelY: 146,
    calloutSide: "right",
    calloutY: 218
  },
  {
    id: "marrakech-safi",
    name: "Marrakech-Safi",
    nameAr: "\u0645\u0631\u0627\u0643\u0634 - \u0622\u0633\u0641\u064A",
    capital: "Marrakech-M\xE9nara",
    prefectureCode: 26,
    codeRangeNote: "26\u201328 Marrakech \xB7 54 Safi \xB7 32 Essaouira",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "Code 26 = Marrakech-M\xE9nara (27\u201328 autres arrondissements).",
    sampleNumber: "41206",
    sampleArabic: "\u0648",
    sampleLatin: "E",
    svgPath: "M198,132 L216,154 L246,162 L254,196 L186,204 L178,166 Z",
    labelX: 214,
    labelY: 174,
    calloutSide: "left",
    calloutY: 256
  },
  {
    id: "draa-tafilalet",
    name: "Dr\xE2a-Tafilalet",
    nameAr: "\u062F\u0631\u0639\u0629 - \u062A\u0627\u0641\u064A\u0644\u0627\u0644\u062A",
    capital: "Errachidia",
    prefectureCode: 25,
    codeRangeNote: "25 Errachidia \xB7 38 Ouarzazate \xB7 39 Zagora",
    verificationStatus: "unverified",
    sourceLabel: "\xC0 valider BO / NARSA",
    sourceNote: "Midelt / Tinghir divergent selon tables publiques secondaires.",
    sampleNumber: "10824",
    sampleArabic: "\u0637",
    sampleLatin: "T",
    svgPath: "M292,150 L340,136 L342,190 L264,234 L254,196 L268,176 Z",
    labelX: 298,
    labelY: 186,
    calloutSide: "right",
    calloutY: 294
  },
  {
    id: "souss-massa",
    name: "Souss-Massa",
    nameAr: "\u0633\u0648\u0633 - \u0645\u0627\u0633\u0629",
    capital: "Agadir-Ida-Outanane",
    prefectureCode: 33,
    codeRangeNote: "33 Agadir \xB7 34 Inezgane \xB7 36 Taroudannt",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "Code 33 corrobor\xE9 pour Agadir-Ida-Outanane.",
    sampleNumber: "52110",
    sampleArabic: "\u0623",
    sampleLatin: "A",
    svgPath: "M186,204 L254,196 L264,234 L224,254 L168,244 L170,218 Z",
    labelX: 214,
    labelY: 228,
    calloutSide: "left",
    calloutY: 326
  },
  {
    id: "guelmim-oued-noun",
    name: "Guelmim-Oued Noun",
    nameAr: "\u0643\u0644\u0645\u064A\u0645 - \u0648\u0627\u062F \u0646\u0648\u0646",
    capital: "Guelmim",
    prefectureCode: 64,
    codeRangeNote: "64 Guelmim \xB7 65 Tan-Tan \xB7 67 Assa-Zag",
    verificationStatus: "unverified",
    sourceLabel: "\xC0 valider BO / NARSA",
    sourceNote: "Code Sidi Ifni non consolid\xE9 dans les sources officielles consult\xE9es.",
    sampleNumber: "16405",
    sampleArabic: "\u0628",
    sampleLatin: "B",
    svgPath: "M168,244 L224,254 L208,292 L124,296 L132,262 Z",
    labelX: 174,
    labelY: 274,
    calloutSide: "right",
    calloutY: 368
  },
  {
    id: "laayoune-sakia-el-hamra",
    name: "La\xE2youne-Sakia El Hamra",
    nameAr: "\u0627\u0644\u0639\u064A\u0648\u0646 - \u0627\u0644\u0633\u0627\u0642\u064A\u0629 \u0627\u0644\u062D\u0645\u0631\u0627\u0621",
    capital: "La\xE2youne",
    prefectureCode: 68,
    codeRangeNote: "68 La\xE2youne \xB7 63 Es-Semara \xB7 69 Boujdour",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "Code 68 corrobor\xE9 pour La\xE2youne (69 Boujdour).",
    sampleNumber: "14880",
    sampleArabic: "\u062F",
    sampleLatin: "D",
    svgPath: "M124,296 L208,292 L182,350 L82,356 L98,318 Z",
    labelX: 145,
    labelY: 326,
    calloutSide: "left",
    calloutY: 396
  },
  {
    id: "dakhla-oued-ed-dahab",
    name: "Dakhla-Oued Ed-Dahab",
    nameAr: "\u0627\u0644\u062F\u0627\u062E\u0644\u0629 - \u0648\u0627\u062F\u064A \u0627\u0644\u0630\u0647\u0628",
    capital: "Oued Ed-Dahab (Dakhla)",
    prefectureCode: 70,
    codeRangeNote: "70 Oued Ed-Dahab \xB7 71 Aousserd",
    verificationStatus: "verified",
    sourceLabel: "Sources publiques concordantes",
    sourceNote: "Code 70 corrobor\xE9 pour Dakhla / Oued Ed-Dahab.",
    sampleNumber: "11290",
    sampleArabic: "\u0647\u0640",
    sampleLatin: "H",
    svgPath: "M82,356 L182,350 L166,432 L46,438 L66,392 Z",
    labelX: 120,
    labelY: 398,
    calloutSide: "right",
    calloutY: 428
  }
];
var REGULATORY_SOURCES = [
  {
    id: "arrete-640-26",
    title: "Arr\xEAt\xE9 minist\xE9riel n\xB0 640.26",
    reference: "Sign\xE9 le 26 mars 2026 \xB7 BO n\xB0 7531 du 3 ao\xFBt 2026",
    date: "03/08/2026",
    authority: "Minist\xE8re du Transport et de la Logistique",
    status: "verified",
    scope: "Mod\xE8le unifi\xE9 national/international : fond blanc r\xE9tror\xE9fl\xE9chissant, caract\xE8res noirs en relief, sigle \xAB MA \xBB int\xE9gr\xE9, lettre arabe doubl\xE9e de son \xE9quivalent latin. Dimensions 520\xD7110 mm (1 ligne), 300\xD7210 mm (2 lignes), 180\xD7200 mm (cyclomoteurs)."
  },
  {
    id: "narsa-clarification-2026",
    title: "Mise au point officielle NARSA \u2014 \xC9ch\xE9ance 31/12/2026",
    reference: "Communiqu\xE9 de presse relay\xE9 (Hespress / LeBrief / MAP News)",
    date: "2026",
    authority: "NARSA (Agence Nationale de la S\xE9curit\xE9 Routi\xE8re)",
    status: "verified",
    scope: "L\u2019\xE9ch\xE9ance du 31/12/2026 concerne uniquement les v\xE9hicules utilis\xE9s pour la circulation internationale portant d\u2019anciennes plaques avec lettres latines et MA s\xE9par\xE9. Les v\xE9hicules circulant uniquement au Maroc remplacent leurs plaques lors de la premi\xE8re mutation (cession)."
  },
  {
    id: "prefecture-codes-table",
    title: "Table des codes pr\xE9fectures & provinces (1 \xE0 87)",
    reference: "Cross-r\xE9f\xE9rence Wikipedia / LicensePlateMania / Loccor",
    date: "2026",
    authority: "Sources publiques secondaires (annexe PDF BO \xE0 int\xE9grer)",
    status: "unverified",
    scope: "Les chefs-lieux principaux (1, 6, 15, 26, 33, 40, 48, 61, 68, 70) sont concordants. Les codes cr\xE9\xE9s r\xE9cemment (78\u201387) pr\xE9sentent des divergences et sont signal\xE9s [NON V\xC9RIFI\xC9 / \xC0 VALIDER]."
  },
  {
    id: "loi-09-08",
    title: "Loi n\xB0 09-08 \u2014 Protection des donn\xE9es personnelles",
    reference: "CNDP \u2014 Royaume du Maroc",
    date: "En vigueur",
    authority: "CNDP",
    status: "verified",
    scope: "Encadre la collecte, le chiffrement, l\u2019acc\xE8s restreint (RBAC) et la suppression des copies de Carte Grise transmises pour v\xE9rification KYC."
  }
];
var REGULATORY_JSON_EXPORT = JSON.stringify(
  {
    schemaVersion: REGULATORY_VERSION,
    notice: "Donn\xE9es compil\xE9es depuis des sources publiques. Validation PDF finale Bulletin Officiel n\xB0 7531 & annexe NARSA requise avant mise en production.",
    sources: REGULATORY_SOURCES,
    plateSpecs: {
      carFrontMm: "520 \xD7 110",
      carRearMm: "300 \xD7 210",
      motoMm: "180 \xD7 200",
      background: "Blanc r\xE9tror\xE9fl\xE9chissant",
      characters: "Noir en relief, double alphabet arabe + latin",
      maIdentifier: "Int\xE9gr\xE9 directement sur la plaque (sans autocollant s\xE9par\xE9)",
      deadline2026Scope: "31/12/2026 applicable aux v\xE9hicules circulant \xE0 l\u2019international uniquement"
    },
    regions: MOROCCO_REGIONS_12.map((r) => ({
      id: r.id,
      name: r.name,
      capital: r.capital,
      prefectureCode: r.prefectureCode,
      codeRangeNote: r.codeRangeNote,
      verificationStatus: r.verificationStatus,
      sourceLabel: r.sourceLabel
    }))
  },
  null,
  2
);

// src/data/moroccoRegionsHierarchy.ts
var LAST_HIERARCHY_VERIFICATION_DATE = "2026-12-28";
var PREFECTURE_ARABIC_NAMES = {
  1: "\u0627\u0644\u0631\u0628\u0627\u0637",
  2: "\u0633\u0644\u0627",
  3: "\u0633\u0644\u0627 \u0627\u0644\u062C\u062F\u064A\u062F\u0629",
  4: "\u0627\u0644\u0635\u062E\u064A\u0631\u0627\u062A - \u062A\u0645\u0627\u0631\u0629",
  5: "\u0627\u0644\u062E\u0645\u064A\u0633\u0627\u062A",
  6: "\u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621 \u0623\u0646\u0641\u0627",
  7: "\u0639\u064A\u0646 \u0627\u0644\u0633\u0628\u0639 - \u0627\u0644\u062D\u064A \u0627\u0644\u0645\u062D\u0645\u062F\u064A",
  8: "\u0627\u0644\u062D\u064A \u0627\u0644\u062D\u0633\u0646\u064A",
  9: "\u0628\u0646 \u0645\u0633\u064A\u0643",
  10: "\u0645\u0648\u0644\u0627\u064A \u0631\u0634\u064A\u062F",
  11: "\u0627\u0644\u0641\u062F\u0627\u0621 - \u0645\u0631\u0633 \u0627\u0644\u0633\u0644\u0637\u0627\u0646",
  12: "\u0645\u0634\u0648\u0631 \u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621",
  13: "\u0633\u064A\u062F\u064A \u0627\u0644\u0628\u0631\u0646\u0648\u0635\u064A",
  14: "\u0627\u0644\u0645\u062D\u0645\u062F\u064A\u0629",
  15: "\u0641\u0627\u0633 \u0627\u0644\u062C\u062F\u064A\u062F",
  16: "\u0641\u0627\u0633 \u0627\u0644\u0645\u062F\u064A\u0646\u0629",
  17: "\u0632\u0648\u0627\u063A\u0629 \u0645\u0648\u0644\u0627\u064A \u064A\u0639\u0642\u0648\u0628",
  18: "\u0635\u0641\u0631\u0648",
  19: "\u0628\u0648\u0644\u0645\u0627\u0646",
  20: "\u0645\u0643\u0646\u0627\u0633",
  21: "\u0645\u0643\u0646\u0627\u0633 \u0627\u0644\u0625\u0633\u0645\u0627\u0639\u064A\u0644\u064A\u0629",
  22: "\u0627\u0644\u062D\u0627\u062C\u0628",
  23: "\u0625\u0641\u0631\u0627\u0646",
  24: "\u062E\u0646\u064A\u0641\u0631\u0629",
  25: "\u0627\u0644\u0631\u0634\u064A\u062F\u064A\u0629",
  26: "\u0645\u0631\u0627\u0643\u0634 \u0627\u0644\u0645\u0646\u0627\u0631\u0629",
  27: "\u0645\u0631\u0627\u0643\u0634 \u0627\u0644\u0645\u062F\u064A\u0646\u0629",
  28: "\u0633\u064A\u062F\u064A \u064A\u0648\u0633\u0641 \u0628\u0646 \u0639\u0644\u064A",
  29: "\u0627\u0644\u062D\u0648\u0632",
  30: "\u0634\u064A\u0634\u0627\u0648\u0629",
  31: "\u0642\u0644\u0639\u0629 \u0627\u0644\u0633\u0631\u0627\u063A\u0646\u0629",
  32: "\u0627\u0644\u0635\u0648\u064A\u0631\u0629",
  33: "\u0623\u0643\u0627\u062F\u064A\u0631 \u0625\u062F\u0627\u0648\u062A\u0646\u0627\u0646",
  34: "\u0625\u0646\u0632\u0643\u0627\u0646 \u0623\u064A\u062A \u0645\u0644\u0648\u0644",
  35: "\u0627\u0634\u062A\u0648\u0643\u0629 \u0623\u064A\u062A \u0628\u0627\u0647\u0627",
  36: "\u062A\u0627\u0631\u0648\u062F\u0627\u0646\u062A",
  37: "\u062A\u064A\u0632\u0646\u064A\u062A",
  38: "\u0648\u0631\u0632\u0627\u0632\u0627\u062A",
  39: "\u0632\u0627\u0643\u0648\u0631\u0629",
  40: "\u0637\u0646\u062C\u0629 \u0623\u0635\u064A\u0644\u0629",
  41: "\u0627\u0644\u0641\u062D\u0635 \u0623\u0646\u062C\u0631\u0629",
  42: "\u0627\u0644\u0639\u0631\u0627\u0626\u0634",
  43: "\u0634\u0641\u0634\u0627\u0648\u0646",
  44: "\u062A\u0637\u0648\u0627\u0646",
  45: "\u0627\u0644\u062D\u0633\u064A\u0645\u0629",
  46: "\u062A\u0627\u0632\u0629",
  47: "\u062A\u0627\u0648\u0646\u0627\u062A",
  48: "\u0648\u062C\u062F\u0629 \u0623\u0646\u062C\u0627\u062F",
  49: "\u0628\u0631\u0643\u0627\u0646",
  50: "\u0627\u0644\u0646\u0627\u0638\u0648\u0631",
  51: "\u062A\u0627\u0648\u0631\u064A\u0631\u062A",
  52: "\u062C\u0631\u0627\u062F\u0629",
  53: "\u0641\u0643\u064A\u0643",
  54: "\u0622\u0633\u0641\u064A",
  55: "\u0627\u0644\u062C\u062F\u064A\u062F\u0629",
  56: "\u0633\u0637\u0627\u062A",
  57: "\u062E\u0631\u064A\u0628\u0643\u0629 / \u0633\u064A\u062F\u064A \u0628\u0646\u0648\u0631 (\u063A\u064A\u0631 \u0645\u0624\u0643\u062F)",
  58: "\u0628\u0646\u0633\u0644\u064A\u0645\u0627\u0646 / \u0627\u0644\u064A\u0648\u0633\u0641\u064A\u0629 (\u063A\u064A\u0631 \u0645\u0624\u0643\u062F)",
  59: "\u0627\u0644\u0642\u0646\u064A\u0637\u0631\u0629 / \u0627\u0644\u0631\u062D\u0627\u0645\u0646\u0629 (\u063A\u064A\u0631 \u0645\u0624\u0643\u062F)",
  61: "\u0628\u0646\u064A \u0645\u0644\u0627\u0644",
  62: "\u0623\u0632\u064A\u0644\u0627\u0644",
  63: "\u0627\u0644\u0633\u0645\u0627\u0631\u0629",
  64: "\u0643\u0644\u0645\u064A\u0645",
  65: "\u0637\u0627\u0646\u0637\u0627\u0646",
  66: "\u0637\u0627\u0637\u0627",
  67: "\u0622\u0633\u0627 \u0627\u0644\u0632\u0627\u0643",
  68: "\u0627\u0644\u0639\u064A\u0648\u0646",
  69: "\u0628\u0648\u062C\u062F\u0648\u0631",
  70: "\u0648\u0627\u062F\u064A \u0627\u0644\u0630\u0647\u0628 (\u0627\u0644\u062F\u0627\u062E\u0644\u0629)",
  71: "\u0623\u0648\u0633\u0631\u062F",
  72: "\u0639\u064A\u0646 \u0627\u0644\u0634\u0642",
  73: "\u0627\u0644\u0646\u0648\u0627\u0635\u0631",
  74: "\u0645\u062F\u064A\u0648\u0646\u0629",
  75: "\u0627\u0644\u0645\u0636\u064A\u0642 \u0627\u0644\u0641\u0646\u064A\u062F\u0642",
  76: "\u0627\u0644\u062F\u0631\u064A\u0648\u0634",
  77: "\u062C\u0631\u0633\u064A\u0641",
  81: "\u0628\u0631\u0634\u064A\u062F",
  82: "\u0633\u064A\u062F\u064A \u0633\u0644\u064A\u0645\u0627\u0646",
  83: "\u0645\u064A\u062F\u0644\u062A",
  85: "\u062A\u0646\u063A\u064A\u0631",
  86: "\u0648\u0632\u0627\u0646"
};
function mapRegionNameToId(regionName) {
  const n = regionName.toLowerCase();
  if (n.includes("tanger")) return "tanger-tetouan-al-hoceima";
  if (n.includes("oriental")) return "oriental";
  if (n.includes("f\xE8s") || n.includes("fes")) return "fes-meknes";
  if (n.includes("rabat")) return "rabat-sale-kenitra";
  if (n.includes("b\xE9ni mellal") || n.includes("beni mellal")) return "beni-mellal-khenifra";
  if (n.includes("casablanca")) return "casablanca-settat";
  if (n.includes("marrakech")) return "marrakech-safi";
  if (n.includes("dr\xE2a") || n.includes("draa")) return "draa-tafilalet";
  if (n.includes("souss")) return "souss-massa";
  if (n.includes("guelmim")) return "guelmim-oued-noun";
  if (n.includes("la\xE2youne") || n.includes("laayoune")) return "laayoune-sakia-el-hamra";
  if (n.includes("dakhla")) return "dakhla-oued-ed-dahab";
  return "casablanca-settat";
}
var MOROCCO_REGIONS_HIERARCHY = MOROCCO_REGIONS_12.map((r) => {
  const geo = MOROCCO_GEO_PATHS[r.id];
  return {
    id: r.id,
    iso: geo?.iso ?? "",
    nameFr: r.name,
    nameAr: r.nameAr,
    capital: r.capital,
    svgPath: geo?.svgPath ?? r.svgPath,
    labelX: geo?.labelX ?? r.labelX,
    labelY: geo?.labelY ?? r.labelY,
    sourceLabel: `${MOROCCO_MAP_SOURCE.provider} (${MOROCCO_MAP_SOURCE.license})`,
    sourceUrl: "https://github.com/wmgeolab/geoBoundaries/raw/9469f09/releaseData/gbOpen/MAR/ADM1/geoBoundaries-MAR-ADM1_simplified.geojson",
    verificationStatus: r.verificationStatus,
    lastVerified: LAST_HIERARCHY_VERIFICATION_DATE
  };
});
var MOROCCO_PREFECTURES_HIERARCHY = MOROCCO_PREFECTURES.map(
  (p) => ({
    id: `pref-${p.code}`,
    regionId: mapRegionNameToId(p.region),
    nameFr: p.name,
    nameAr: PREFECTURE_ARABIC_NAMES[p.code] ?? "",
    code: p.code,
    sourceRef: p.source,
    verificationStatus: p.verificationStatus,
    lastVerified: LAST_HIERARCHY_VERIFICATION_DATE
  })
);
function getPrefecturesForRegion(regionId) {
  return MOROCCO_PREFECTURES_HIERARCHY.filter((p) => p.regionId === regionId).sort(
    (a, b) => a.code - b.code
  );
}
function findRegionForPrefectureCode(code) {
  const pref = MOROCCO_PREFECTURES_HIERARCHY.find((p) => p.code === code);
  if (!pref) return void 0;
  return MOROCCO_REGIONS_HIERARCHY.find((r) => r.id === pref.regionId);
}

// src/lib/carteGriseWorkflow.ts
var ALLOW_REGULATORY_OVERRIDE = false;
var CARTE_GRISE_FIELD_LABELS_FR = {
  registrationNumber: "N\xB0 d\u2019immatriculation",
  arabicLetter: "Lettre arabe (s\xE9rie)",
  prefectureCode: "Code ville / pr\xE9fecture",
  make: "Marque",
  modelType: "Mod\xE8le / Type",
  vin: "N\xB0 de ch\xE2ssis (VIN)",
  firstRegistrationDate: "1\xE8re mise en circulation",
  vehicleCategory: "Cat\xE9gorie v\xE9hicule",
  holderFullName: "Titulaire (carte grise)",
  holderAddress: "Adresse du titulaire (non contraignante)",
  administrativeRegionId: "R\xE9gion administrative d\xE9riv\xE9e",
  plateFormatHint: "Format de plaque d\xE9duit"
};
var VALID_CARTE_GRISE_TRANSITIONS = {
  UPLOADED: ["PROCESSING", "REVIEW_REQUIRED", "REJECTED", "REPLACED"],
  PROCESSING: ["REVIEW_REQUIRED", "REJECTED", "REPLACED"],
  REVIEW_REQUIRED: ["VERIFIED", "REJECTED", "REPLACED"],
  VERIFIED: ["REPLACED"],
  REJECTED: ["REPLACED", "REVIEW_REQUIRED"],
  REPLACED: []
};
function isValidCarteGriseTransition(from, to) {
  if (from === to) return true;
  return VALID_CARTE_GRISE_TRANSITIONS[from].includes(to);
}
function makeMissingField(reason) {
  return {
    value: null,
    rawOcrValue: null,
    confidence: "missing",
    source: "missing",
    missingReason: reason
  };
}
function runCarteGriseExtraction(params) {
  const nowIso = params.nowIso ?? (/* @__PURE__ */ new Date()).toISOString();
  const id = `ext-${nowIso.replace(/[^0-9]/g, "").slice(0, 14)}`;
  const fields = {
    registrationNumber: makeMissingField("OCR serveur non actif \u2014 saisie ou v\xE9rification manuelle requise."),
    arabicLetter: makeMissingField("Lettre arabe non lue automatiquement."),
    prefectureCode: makeMissingField("Code ville/pr\xE9fecture non d\xE9tect\xE9 automatiquement."),
    make: makeMissingField("Marque non lue automatiquement."),
    modelType: makeMissingField("Mod\xE8le / type non lu automatiquement."),
    vin: makeMissingField("N\xB0 de ch\xE2ssis (VIN) non lu automatiquement."),
    firstRegistrationDate: makeMissingField("Date de 1\xE8re mise en circulation non lue automatiquement."),
    vehicleCategory: makeMissingField("Cat\xE9gorie \xE0 confirmer manuellement."),
    holderFullName: makeMissingField("Titulaire non lu automatiquement."),
    holderAddress: makeMissingField("Adresse titulaire non lue (ne d\xE9finit pas le code plaque)."),
    administrativeRegionId: makeMissingField("Aucune r\xE9gion d\xE9duite sans code pr\xE9fecture v\xE9rifi\xE9."),
    plateFormatHint: makeMissingField("Format \xE0 confirmer selon le v\xE9hicule.")
  };
  if (params.explicitSpecimenPayload) {
    const p = params.explicitSpecimenPayload;
    const set = (key, val, conf) => {
      if (val !== void 0 && val !== null && val !== "") {
        fields[key] = {
          value: val,
          rawOcrValue: val,
          confidence: conf,
          source: "ocr"
        };
      }
    };
    set("registrationNumber", p.registrationNumber, "high");
    set("arabicLetter", p.arabicLetter, "medium");
    set("prefectureCode", p.prefectureCode, "high");
    set("make", p.make, "high");
    set("modelType", p.modelType, "medium");
    set("vin", p.vin, "low");
    set("firstRegistrationDate", p.firstRegistrationDate, "high");
    set("vehicleCategory", p.vehicleCategory, "high");
    set("holderFullName", p.holderFullName, "medium");
    set("holderAddress", p.holderAddress, "low");
    if (p.prefectureCode && findRegionForPrefectureCode(p.prefectureCode)) {
      const reg = findRegionForPrefectureCode(p.prefectureCode);
      set("administrativeRegionId", reg.id, "high");
    }
    set("plateFormatHint", p.plateFormatHint, "high");
    return {
      id,
      engine: params.engineLabel ?? "SPECIMEN_DEMO_EXTRACTOR",
      ocrAvailable: false,
      status: "partial",
      extractedAt: nowIso,
      noticeFr: "Extraction effectu\xE9e \xE0 partir du sp\xE9cimen d\xE9mo (MOCK_PILOT_DATA). V\xE9rifiez chaque champ et compl\xE9tez les mentions MISSING / UNREADABLE.",
      noticeAr: "\u062A\u0645 \u0627\u0633\u062A\u062E\u0631\u0627\u062C \u0645\u0639\u0637\u064A\u0627\u062A \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A \u0641\u0642\u0637 (MOCK_PILOT_DATA). \u064A\u064F\u0631\u062C\u0649 \u0645\u0631\u0627\u062C\u0639\u0629 \u062C\u0645\u064A\u0639 \u0627\u0644\u062E\u0627\u0646\u0627\u062A \u0648\u0627\u0633\u062A\u0643\u0645\u0627\u0644 \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0646\u0627\u0642\u0635\u0629.",
      fields
    };
  }
  const combinedName = params.rectoFileName || params.versoFileName || "";
  const match = combinedName.match(/(\d{1,5})[-_\s]([1-9]\d?)\.(pdf|jpe?g|png)$/i);
  let extractedCount = 0;
  if (match) {
    const seq = match[1];
    const code = Number(match[2]);
    if (Number(seq) >= 1 && Number(seq) <= 99999) {
      fields.registrationNumber = {
        value: seq,
        rawOcrValue: seq,
        confidence: "low",
        source: "ocr"
      };
      extractedCount += 1;
    }
    if (code >= 1 && code <= 86) {
      fields.prefectureCode = {
        value: code,
        rawOcrValue: code,
        confidence: "low",
        source: "ocr"
      };
      extractedCount += 1;
      const derivedReg = findRegionForPrefectureCode(code);
      if (derivedReg) {
        fields.administrativeRegionId = {
          value: derivedReg.id,
          rawOcrValue: derivedReg.id,
          confidence: "low",
          source: "ocr"
        };
      }
    }
  }
  if (extractedCount > 0) {
    return {
      id,
      engine: params.engineLabel ?? "FILENAME_HINT_NO_OCR",
      ocrAvailable: false,
      status: "partial",
      extractedAt: nowIso,
      noticeFr: "OCR serveur non actif : seuls les indices explicites du nom de fichier ont \xE9t\xE9 pr\xE9remplis (confiance limit\xE9e). Les autres champs sont marqu\xE9s MISSING / UNREADABLE et doivent \xEAtre v\xE9rifi\xE9s ou saisis.",
      noticeAr: "\u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0622\u0644\u064A\u0629 (OCR) \u063A\u064A\u0631 \u0645\u0641\u0639\u0651\u0644\u0629 \u0639\u0644\u0649 \u0627\u0644\u062E\u0627\u062F\u0645 \u062D\u0627\u0644\u064A\u0627\u064B: \u062A\u0645 \u0627\u0633\u062A\u062E\u0631\u0627\u062C \u0645\u0624\u0634\u0631\u0627\u062A \u0623\u0648\u0644\u064A\u0629 \u0645\u0646 \u0627\u0633\u0645 \u0627\u0644\u0645\u0644\u0641 \u0641\u0642\u0637. \u0627\u0644\u062E\u0627\u0646\u0627\u062A \u0627\u0644\u0623\u062E\u0631\u0649 \u0645\u0639\u0644\u0651\u0645\u0629 \u0628\u0640 MISSING / UNREADABLE \u0648\u064A\u062C\u0628 \u0625\u0643\u0645\u0627\u0644\u0647\u0627.",
      fields
    };
  }
  return {
    id,
    engine: params.engineLabel ?? "MANUAL_REQUIRED_NO_OCR",
    ocrAvailable: false,
    status: "manual_required",
    extractedAt: nowIso,
    noticeFr: "Vos documents sont bien import\xE9s. Le service OCR serveur n\u2019\xE9tant pas activ\xE9, aucune valeur n\u2019a \xE9t\xE9 invent\xE9e : tous les champs illisibles ou absents sont signal\xE9s MISSING / UNREADABLE.",
    noticeAr: "\u062A\u0645 \u0631\u0641\u0639 \u0648\u062B\u0627\u0626\u0642\u0643\u0645 \u0628\u0646\u062C\u0627\u062D. \u0628\u0645\u0627 \u0623\u0646 \u062E\u062F\u0645\u0629 OCR \u063A\u064A\u0631 \u0645\u0641\u0639\u0651\u0644\u0629\u060C \u0644\u0645 \u064A\u062A\u0645 \u0627\u062E\u062A\u0644\u0627\u0642 \u0623\u064A \u0642\u064A\u0645\u0629: \u0627\u0644\u062E\u0627\u0646\u0627\u062A \u0627\u0644\u0646\u0627\u0642\u0635\u0629 \u0623\u0648 \u063A\u064A\u0631 \u0627\u0644\u0645\u0642\u0631\u0648\u0621\u0629 \u0645\u0639\u0644\u0651\u0645\u0629 \u0628\u0640 MISSING / UNREADABLE.",
    fields
  };
}
function fieldsFromExtraction(extraction) {
  return {
    registrationNumber: extraction.fields.registrationNumber.value,
    arabicLetter: extraction.fields.arabicLetter.value,
    prefectureCode: extraction.fields.prefectureCode.value,
    make: extraction.fields.make.value,
    modelType: extraction.fields.modelType.value,
    vin: extraction.fields.vin.value,
    firstRegistrationDate: extraction.fields.firstRegistrationDate.value,
    vehicleCategory: extraction.fields.vehicleCategory.value ?? "",
    holderFullName: extraction.fields.holderFullName.value,
    holderAddress: extraction.fields.holderAddress.value,
    administrativeRegionId: extraction.fields.administrativeRegionId.value,
    plateFormatHint: extraction.fields.plateFormatHint.value
  };
}
function normValue(v) {
  if (v === void 0 || v === null) return null;
  const s = String(v).trim();
  return s.length === 0 ? null : s;
}
function computeManualFieldDiffs(extraction, reviewed, actor = "customer", editedAt = (/* @__PURE__ */ new Date()).toISOString()) {
  const diffs = [];
  const keys = Object.keys(CARTE_GRISE_FIELD_LABELS_FR);
  for (const key of keys) {
    const rawVal = normValue(extraction.fields[key]?.rawOcrValue);
    const nextVal = normValue(reviewed[key]);
    if (rawVal !== nextVal) {
      diffs.push({
        field: key,
        labelFr: CARTE_GRISE_FIELD_LABELS_FR[key],
        ocrValue: rawVal,
        correctedValue: nextVal,
        editedAt,
        actor
      });
    }
  }
  return diffs;
}
function evaluateRegionConsistency(params) {
  const checkedAt = params.checkedAt ?? (/* @__PURE__ */ new Date()).toISOString();
  const overrideAllowed = params.allowRegulatoryOverride ?? ALLOW_REGULATORY_OVERRIDE;
  const cleanReason = params.overrideReason?.trim() || null;
  const derivedRegion = params.derivedPrefectureCode ? findRegionForPrefectureCode(params.derivedPrefectureCode) : null;
  if (!params.derivedPrefectureCode || !derivedRegion) {
    return {
      derivedPrefectureCode: params.derivedPrefectureCode ?? null,
      derivedRegionId: null,
      selectedRegionId: params.selectedRegionId,
      selectedPrefectureCode: params.selectedPrefectureCode,
      status: "indeterminate",
      blocked: false,
      overrideAllowed,
      overrideApplied: false,
      overrideReason: null,
      messageFr: "Code ville non d\xE9tect\xE9 automatiquement sur la carte grise : la r\xE9gion s\xE9lectionn\xE9e sera obligatoirement v\xE9rifi\xE9e par un op\xE9rateur BLAKTY avant fabrication.",
      messageAr: "\u0644\u0645 \u064A\u062A\u0645 \u0627\u0644\u062A\u0639\u0631\u0641 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0639\u0644\u0649 \u0631\u0645\u0632 \u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0641\u064A \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0631\u0645\u0627\u062F\u064A\u0629: \u0633\u064A\u062A\u0645 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062C\u0647\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \u0645\u0646 \u0637\u0631\u0641 \u0641\u0631\u064A\u0642 BLAKTY \u0642\u0628\u0644 \u0627\u0644\u062A\u0635\u0646\u064A\u0639.",
      legalBasisNoteFr: "Aucune d\xE9duction automatique n\u2019est effectu\xE9e depuis l\u2019adresse postale du titulaire (r\xE8gle de correspondance \xE0 confirmer juridiquement).",
      checkedAt
    };
  }
  const prefBelongsToSelectedRegion = params.selectedPrefectureCode ? getPrefecturesForRegion(params.selectedRegionId).some(
    (p) => p.code === params.selectedPrefectureCode
  ) : false;
  const regionMatches = params.selectedRegionId === derivedRegion.id;
  const codeMatches = params.selectedPrefectureCode === null ? regionMatches : params.selectedPrefectureCode === params.derivedPrefectureCode && prefBelongsToSelectedRegion;
  if (regionMatches && codeMatches) {
    return {
      derivedPrefectureCode: params.derivedPrefectureCode,
      derivedRegionId: derivedRegion.id,
      selectedRegionId: params.selectedRegionId,
      selectedPrefectureCode: params.selectedPrefectureCode ?? params.derivedPrefectureCode,
      status: "match",
      blocked: false,
      overrideAllowed,
      overrideApplied: false,
      overrideReason: null,
      messageFr: `Coh\xE9rence confirm\xE9e : la r\xE9gion s\xE9lectionn\xE9e correspond au code ${params.derivedPrefectureCode} d\xE9tect\xE9 sur la carte grise.`,
      messageAr: `\u062A\u0637\u0627\u0628\u0642 \u0645\u0624\u0643\u062F: \u0627\u0644\u062C\u0647\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \u062A\u062A\u0648\u0627\u0641\u0642 \u0645\u0639 \u0627\u0644\u0631\u0645\u0632 ${params.derivedPrefectureCode} \u0627\u0644\u0645\u0633\u062A\u062E\u0631\u062C \u0645\u0646 \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0631\u0645\u0627\u062F\u064A\u0629.`,
      legalBasisNoteFr: "V\xE9rification administrative bas\xE9e exclusivement sur le code pr\xE9fecture issu de la carte grise (hors adresse du titulaire).",
      checkedAt
    };
  }
  const overrideApplied = Boolean(overrideAllowed && cleanReason && cleanReason.length >= 6);
  return {
    derivedPrefectureCode: params.derivedPrefectureCode,
    derivedRegionId: derivedRegion.id,
    selectedRegionId: params.selectedRegionId,
    selectedPrefectureCode: params.selectedPrefectureCode,
    status: "mismatch",
    blocked: !overrideApplied,
    overrideAllowed,
    overrideApplied,
    overrideReason: overrideApplied ? cleanReason : null,
    messageFr: "\u26A0\uFE0F La r\xE9gion s\xE9lectionn\xE9e ne correspond pas aux informations d\xE9tect\xE9es sur votre carte grise. V\xE9rifiez votre choix avant de continuer.",
    messageAr: "\u26A0\uFE0F \u0627\u0644\u062C\u0647\u0629 \u0627\u0644\u0645\u062E\u062A\u0627\u0631\u0629 \u0644\u0627 \u062A\u062A\u0637\u0627\u0628\u0642 \u0645\u0639 \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u0631\u062C\u0629 \u0645\u0646 \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0631\u0645\u0627\u062F\u064A\u0629. \u064A\u064F\u0631\u062C\u0649 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u062E\u062A\u064A\u0627\u0631\u0643\u0645 \u0642\u0628\u0644 \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629.",
    legalBasisNoteFr: overrideAllowed ? "D\xE9rogation encadr\xE9e activ\xE9e (motif obligatoire journalis\xE9 dans le dossier d\u2019audit)." : "D\xE9rogation d\xE9sactiv\xE9e (ALLOW_REGULATORY_OVERRIDE = false) en attente de confirmation juridique \u2014 voir OPEN_REGULATORY_QUESTIONS.md.",
    checkedAt
  };
}
function buildSeparatedOrderParties(params) {
  const vehicleHolder = {
    fullName: params.reviewedFields.holderFullName?.trim() || null,
    address: params.reviewedFields.holderAddress?.trim() || null,
    source: "carte_grise"
  };
  const requester = params.requesterInput.isDifferentFromHolder ? {
    isDifferentFromHolder: true,
    fullName: params.requesterInput.fullName.trim(),
    phone: params.requesterInput.phone.trim(),
    email: params.requesterInput.email.trim(),
    relationship: params.requesterInput.relationship.trim()
  } : {
    isDifferentFromHolder: false,
    fullName: params.requesterInput.fullName.trim() || vehicleHolder.fullName || "",
    phone: params.requesterInput.phone.trim(),
    email: params.requesterInput.email.trim(),
    relationship: "titulaire"
  };
  const recipient = params.recipientInput?.isDifferentFromRequester ? {
    isDifferentFromRequester: true,
    fullName: params.recipientInput.fullName.trim(),
    phone: params.recipientInput.phone.trim(),
    city: params.recipientInput.city.trim(),
    address: params.recipientInput.address.trim()
  } : null;
  return { vehicleHolder, requester, recipient };
}
function replaceCarteGriseFile(dossier, side, nextFile, actor, role = "customer") {
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const prevFile = side === "recto" ? dossier.rectoFile : dossier.versoFile;
  const nextVersion = (prevFile?.version ?? 0) + 1;
  const createdFile = {
    ...nextFile,
    version: nextVersion,
    status: "UPLOADED",
    replacedByFileId: null
  };
  const fileHistory = [...dossier.fileHistory];
  if (prevFile) {
    fileHistory.push({
      ...prevFile,
      status: "REPLACED",
      replacedByFileId: createdFile.id
    });
  }
  const nextStatus = dossier.status === "REJECTED" || dossier.status === "VERIFIED" ? "REVIEW_REQUIRED" : "REVIEW_REQUIRED";
  const auditEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1e3)}`,
    timestamp: nowIso,
    actor,
    role,
    action: prevFile ? `Remplacement ${side} (v${prevFile.version} \u2192 v${nextVersion})` : `Ajout ${side}`,
    fromStatus: dossier.status,
    toStatus: nextStatus,
    diffSummary: prevFile ? `${prevFile.originalName} marqu\xE9 REPLACED \u2192 ${createdFile.originalName}` : `Fichier ${createdFile.originalName} ajout\xE9 (${side}).`
  };
  return {
    ...dossier,
    status: nextStatus,
    rectoFile: side === "recto" ? createdFile : dossier.rectoFile,
    versoFile: side === "verso" ? createdFile : dossier.versoFile,
    fileHistory,
    rejectionReason: null,
    auditTrail: [auditEntry, ...dossier.auditTrail],
    updatedAt: nowIso
  };
}

// packages/contracts/compliance.ts
var COMPLIANCE_NON_AFFILIATION_NOTICE = "BLAKTY est un atelier priv\xE9 ind\xE9pendant et n\u2019est ni un portail officiel de la NARSA ni un service gouvernemental.";
var KNOWN_VERIFIED_STATES = /* @__PURE__ */ new Set(["verified", "verified_public_source"]);
var KNOWN_TODO_VERIFY_STATES = /* @__PURE__ */ new Set([
  "unverified",
  "partially_verified",
  "unverified_annex_required",
  "TODO_VERIFY",
  "TODO_LEGAL"
]);
function normalizeVerificationState(rawStatus) {
  if (typeof rawStatus !== "string") return "blocked";
  const normalized = rawStatus.trim();
  if (KNOWN_VERIFIED_STATES.has(normalized)) return "verified";
  if (KNOWN_TODO_VERIFY_STATES.has(normalized)) return "TODO_VERIFY";
  return "blocked";
}
function combineComplianceStates(states) {
  if (states.length === 0) return "blocked";
  if (states.includes("blocked")) return "blocked";
  if (states.includes("TODO_VERIFY")) return "TODO_VERIFY";
  return "verified";
}
var STANDARD_PLATE_FORMATS = /* @__PURE__ */ new Set(["car-front", "car-rear", "moto"]);
var VALID_QUANTITY_MODES = /* @__PURE__ */ new Set(["unit", "pair", "moto"]);
function evaluatePlateCompliance(input) {
  const errors = [];
  const warnings = [];
  const rawFormat = typeof input.format === "string" ? input.format.trim() : "";
  let formatState = "blocked";
  if (STANDARD_PLATE_FORMATS.has(rawFormat)) {
    formatState = "verified";
  } else if (rawFormat === "special") {
    formatState = "TODO_VERIFY";
    warnings.push("Format sp\xE9cial : annexe technique \xE0 confirmer sur le Bulletin Officiel.");
  } else {
    formatState = "blocked";
    errors.push(`Format de plaque non reconnu ou bloqu\xE9 : ${rawFormat || "absent"}.`);
  }
  let specialKindState = "verified";
  if (rawFormat === "special") {
    const rawKind = typeof input.specialKind === "string" ? input.specialKind.trim() : "";
    if (rawKind === "remorque") {
      specialKindState = "verified";
    } else if (rawKind === "w18") {
      specialKindState = "TODO_VERIFY";
      warnings.push(
        "S\xE9rie W18 : rendu graphique indicatif, annexe officielle \xE0 valider avant fabrication."
      );
    } else if (rawKind === "collection") {
      specialKindState = "blocked";
      errors.push(
        "S\xE9rie collection noir/or bloqu\xE9e pour la fabrication : aucun texte officiel v\xE9rifi\xE9 ne l\u2019autorise sur voie publique."
      );
    } else {
      specialKindState = "blocked";
      errors.push(`Sous-type sp\xE9cial inconnu ou non autoris\xE9 : ${rawKind || "absent"}.`);
    }
  }
  const rawQty = typeof input.quantityMode === "string" ? input.quantityMode.trim() : "";
  let quantityModeState = "blocked";
  if (!VALID_QUANTITY_MODES.has(rawQty)) {
    quantityModeState = "blocked";
    errors.push(`Mode de quantit\xE9 invalide : ${rawQty || "absent"}.`);
  } else if (rawFormat === "moto" && rawQty === "pair") {
    quantityModeState = "blocked";
    errors.push("Le format Moto / Cyclomoteur (180\xD7200 mm) ne se commande pas en paire voiture.");
  } else {
    quantityModeState = "verified";
  }
  const rawNumber = typeof input.number === "string" ? input.number.trim() : "";
  let numberState = "blocked";
  if (!/^\d{1,5}$/.test(rawNumber)) {
    numberState = "blocked";
    errors.push("Le num\xE9ro d\u2019ordre doit contenir uniquement 1 \xE0 5 chiffres.");
  } else {
    const numVal = Number(rawNumber);
    if (numVal < 1 || numVal > 99999) {
      numberState = "blocked";
      errors.push("Le num\xE9ro d\u2019ordre doit \xEAtre compris entre 1 et 99 999.");
    } else {
      numberState = "verified";
    }
  }
  const letterState = normalizeVerificationState(input.letterVerificationStatus);
  if (letterState === "blocked") {
    errors.push("Lettre de s\xE9rie arabe absente ou non reconnue.");
  } else if (letterState === "TODO_VERIFY") {
    warnings.push(
      "Correspondance lettre arabe/latine non confirm\xE9e sur l\u2019annexe PDF officielle (TODO_VERIFY)."
    );
  }
  const prefectureState = normalizeVerificationState(input.prefectureVerificationStatus);
  if (prefectureState === "blocked") {
    errors.push("Code pr\xE9fecture/province non r\xE9f\xE9renc\xE9.");
  } else if (prefectureState === "TODO_VERIFY") {
    warnings.push("Code pr\xE9fecture/province marqu\xE9 [NON V\xC9RIFI\xC9 / \xC0 VALIDER] (TODO_VERIFY).");
  }
  const state = combineComplianceStates([
    formatState,
    specialKindState,
    quantityModeState,
    numberState,
    letterState,
    prefectureState
  ]);
  return {
    state,
    validForDraft: errors.length === 0,
    productionAllowed: state === "verified" && errors.length === 0,
    errors,
    warnings,
    checks: {
      format: formatState,
      specialKind: specialKindState,
      quantityMode: quantityModeState,
      number: numberState,
      letter: letterState,
      prefecture: prefectureState
    }
  };
}
var BLOCKED_PRODUCTION_PAYMENT_STATES = /* @__PURE__ */ new Set([
  "failed",
  "cancelled",
  "expired",
  "refunded"
]);
function evaluateProductionComplianceGate(input) {
  const kycRequired = input.kycRequired !== false;
  const docStatus = typeof input.documentStatus === "string" ? input.documentStatus : "none";
  if (kycRequired) {
    if (docStatus !== "verified") {
      return {
        state: "blocked",
        allowed: false,
        requiresHumanReview: true,
        ruleId: "PRODUCTION_KYC_GATE",
        reason: `Production bloqu\xE9e : statut documentaire \xAB ${docStatus} \xBB (v\xE9rification humaine requise).`
      };
    }
  } else if (docStatus !== "not_required" && docStatus !== "verified") {
    return {
      state: "blocked",
      allowed: false,
      requiresHumanReview: true,
      ruleId: "PRODUCTION_KYC_GATE",
      reason: `Production bloqu\xE9e : statut documentaire \xAB ${docStatus} \xBB invalide.`
    };
  }
  if (typeof input.paymentStatus === "string" && BLOCKED_PRODUCTION_PAYMENT_STATES.has(input.paymentStatus)) {
    return {
      state: "blocked",
      allowed: false,
      requiresHumanReview: true,
      ruleId: "PRODUCTION_PAYMENT_GATE",
      reason: `Production bloqu\xE9e : statut paiement \xAB ${input.paymentStatus} \xBB.`
    };
  }
  if (input.plateComplianceState && input.plateComplianceState !== "verified") {
    return {
      state: input.plateComplianceState,
      allowed: false,
      requiresHumanReview: true,
      ruleId: "PRODUCTION_PLATE_COMPLIANCE_GATE",
      reason: input.plateComplianceState === "TODO_VERIFY" ? "Production bloqu\xE9e : r\xE8gle plaque en attente de v\xE9rification officielle (TODO_VERIFY)." : "Production bloqu\xE9e : configuration de plaque non conforme."
    };
  }
  return {
    state: "verified",
    allowed: true,
    requiresHumanReview: false,
    ruleId: "PRODUCTION_GATE",
    reason: "Toutes les v\xE9rifications de conformit\xE9 production sont satisfaites."
  };
}

// src/lib/orderWorkflow.ts
var ORDER_OPS_STATUS_META = {
  draft: {
    labelFr: "Brouillon",
    shortFr: "Brouillon",
    badgeClass: "bg-sand text-stone dark:bg-walnut-surface dark:text-sand-soft border-sand-strong",
    stepIndex: 0
  },
  submitted: {
    labelFr: "Soumise",
    shortFr: "Soumise",
    badgeClass: "bg-brass/15 text-brass-text dark:text-brass-pale border-brass/45",
    stepIndex: 1
  },
  kyc_pending: {
    labelFr: "En attente v\xE9rif. KYC",
    shortFr: "Attente KYC",
    badgeClass: "bg-terracotta/15 text-terracotta-deep dark:text-brass-pale border-terracotta/45",
    stepIndex: 2
  },
  kyc_verified: {
    labelFr: "V\xE9rifi\xE9e",
    shortFr: "V\xE9rifi\xE9e",
    badgeClass: "bg-olive/15 text-olive dark:text-olive-light border-olive/45",
    stepIndex: 3
  },
  awaiting_production: {
    labelFr: "En attente prod.",
    shortFr: "Attente prod.",
    badgeClass: "bg-brass/20 text-brass-deep dark:text-brass-pale border-brass/55",
    stepIndex: 4
  },
  in_production: {
    labelFr: "En fabrication",
    shortFr: "Fabrication",
    badgeClass: "bg-olive/20 text-olive-dark dark:text-olive-light border-olive/50",
    stepIndex: 5
  },
  ready: {
    labelFr: "Pr\xEAte",
    shortFr: "Pr\xEAte",
    badgeClass: "bg-brass-text/18 text-brass-deep dark:text-brass-pale border-brass/55",
    stepIndex: 6
  },
  shipped: {
    labelFr: "Exp\xE9di\xE9e",
    shortFr: "Exp\xE9di\xE9e",
    badgeClass: "bg-terracotta/18 text-terracotta-deep dark:text-terracotta-pale border-terracotta/50",
    stepIndex: 7
  },
  delivered: {
    labelFr: "Livr\xE9e",
    shortFr: "Livr\xE9e",
    badgeClass: "bg-olive text-ivory border-olive",
    stepIndex: 8
  },
  rejected: {
    labelFr: "Rejet\xE9e",
    shortFr: "Rejet\xE9e",
    badgeClass: "bg-burgundy/15 text-burgundy dark:text-alert-soft border-burgundy/40",
    stepIndex: -1
  },
  cancelled: {
    labelFr: "Annul\xE9e",
    shortFr: "Annul\xE9e",
    badgeClass: "bg-charcoal/10 text-charcoal-soft dark:bg-walnut-border/60 dark:text-sand-soft border-sand-strong",
    stepIndex: -2
  }
};
var ALLOWED_ORDER_TRANSITIONS = {
  draft: ["submitted", "cancelled"],
  submitted: ["kyc_pending", "awaiting_production", "rejected", "cancelled"],
  kyc_pending: ["kyc_verified", "rejected", "cancelled"],
  kyc_verified: ["awaiting_production", "in_production", "cancelled"],
  awaiting_production: ["in_production", "cancelled"],
  in_production: ["ready", "cancelled"],
  ready: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  rejected: ["kyc_pending", "cancelled"],
  cancelled: []
};
function validateOrderTransition(order, nextStatus, role, note) {
  if (role === "readonly") {
    return { allowed: false, error: "Permission refus\xE9e : le r\xF4le Lecture seule ne peut pas modifier un statut." };
  }
  if (order.status === nextStatus) {
    return { allowed: false, error: "La commande est d\xE9j\xE0 dans ce statut." };
  }
  const allowed = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
  if (!allowed.includes(nextStatus)) {
    return {
      allowed: false,
      error: `Transition interdite : \xAB ${ORDER_OPS_STATUS_META[order.status].labelFr} \xBB \u2192 \xAB ${ORDER_OPS_STATUS_META[nextStatus].labelFr} \xBB.`
    };
  }
  if ((nextStatus === "rejected" || nextStatus === "cancelled") && (!note || note.trim().length < 4)) {
    return {
      allowed: false,
      error: "Un motif explicite (minimum 4 caract\xE8res) est obligatoire pour rejeter ou annuler une commande."
    };
  }
  const needsVerifiedKyc = nextStatus === "kyc_verified" || nextStatus === "awaiting_production" || nextStatus === "in_production";
  if (needsVerifiedKyc && order.kycRequired) {
    const docStatus = order.kycDocument?.status ?? "none";
    if (nextStatus === "kyc_verified" && docStatus === "none") {
      return {
        allowed: false,
        error: "Impossible de valider le KYC sans carte grise d\xE9pos\xE9e dans le coffre priv\xE9."
      };
    }
    if (nextStatus === "awaiting_production" || nextStatus === "in_production") {
      const gate = evaluateProductionComplianceGate({
        kycRequired: order.kycRequired,
        documentStatus: docStatus
      });
      if (!gate.allowed) {
        return {
          allowed: false,
          error: "Production bloqu\xE9e : la carte grise doit d\u2019abord \xEAtre explicitement v\xE9rifi\xE9e (statut \xAB V\xE9rifi\xE9e \xBB)."
        };
      }
    }
  }
  return { allowed: true };
}
function buildTransitionEntry(from, to, actor, role, note, timestamp) {
  return {
    from,
    to,
    at: timestamp ?? (/* @__PURE__ */ new Date()).toISOString(),
    actor,
    role,
    note: note?.trim() || void 0
  };
}
function sanitizeCsvCell(value) {
  const str = String(value ?? "");
  const needsPrefix = /^[=+\-@\t\r]/.test(str);
  const safe = needsPrefix ? `'${str}` : str;
  if (/[",\n\r;]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
function exportOrdersToCsv(orders) {
  const headers = [
    "ID Commande",
    "Date creation",
    "Statut",
    "Client B2B",
    "Nom client",
    "Telephone",
    "Ville",
    "Plaque",
    "Transporteur",
    "N Suivi",
    "Statut KYC",
    "Zone livraison",
    "Total fig\xE9 (MAD)",
    "Date effet tarif",
    "Snapshot verrouill\xE9"
  ];
  const lines = [headers.map(sanitizeCsvCell).join(";")];
  for (const o of orders) {
    lines.push(
      [
        o.id,
        o.createdAt,
        ORDER_OPS_STATUS_META[o.status].labelFr,
        o.isB2b ? "B2B" : "B2C",
        o.customer.fullName,
        o.customer.phone,
        o.customer.city,
        `${o.plate.number} | ${o.plate.arabicLetter} | ${o.plate.prefectureCode}`,
        o.carrier,
        o.parcelNumber,
        o.kycDocument?.status ?? "none",
        o.priceSnapshot.deliveryZoneLabel,
        o.priceSnapshot.totalDh,
        o.priceSnapshot.effectiveFrom,
        o.priceSnapshot.lockedAt
      ].map(sanitizeCsvCell).join(";")
    );
  }
  return lines.join("\n");
}
function formatMoroccanWaDigits(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("212")) return digits;
  if (digits.startsWith("00212")) return digits.slice(2);
  if (digits.startsWith("0")) return `212${digits.slice(1)}`;
  return `212${digits}`;
}
function buildHonestWhatsAppLink(phone, order) {
  const digits = formatMoroccanWaDigits(phone);
  const plateLabel = `${order.plate.number} | ${order.plate.arabicLetter} | ${order.plate.prefectureCode}`;
  const statusLabel = ORDER_OPS_STATUS_META[order.status].labelFr;
  const trackingPart = order.parcelNumber && order.parcelNumber !== "EN-ATTENTE" ? ` \xB7 Suivi ${order.carrier} : ${order.parcelNumber}` : "";
  const message = `Bonjour ${order.customer.fullName}, point sur votre commande BLAKTY ${order.id} (${plateLabel}) \u2014 Statut : ${statusLabel}${trackingPart}. Montant TTC fig\xE9 : ${order.priceSnapshot.totalDh} DH.`;
  return {
    url: `https://wa.me/${digits}?text=${encodeURIComponent(message)}`,
    message,
    autoSent: false
  };
}
var ALLOWED_KYC_MIME_TYPES = ["image/jpeg", "image/png", "application/pdf"];
var MAX_KYC_BYTES = 10 * 1024 * 1024;
function verifyMagicBytes(buffer, mimeType) {
  if (buffer.length < 4) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
  }
  if (mimeType === "image/png") {
    return buffer[0] === 137 && buffer[1] === 80 && buffer[2] === 78 && buffer[3] === 71;
  }
  if (mimeType === "application/pdf") {
    return buffer[0] === 37 && buffer[1] === 80 && buffer[2] === 68 && buffer[3] === 70;
  }
  return false;
}

// server/carteGriseRoutes.ts
function buildSeedDossiers(retentionDays) {
  const nowIso = "2026-12-28T09:15:00.000Z";
  const retentionExp = new Date(Date.now() + retentionDays * 864e5).toISOString();
  const ext1 = runCarteGriseExtraction({
    rectoFileName: "specimen-oujda-recto.png",
    versoFileName: "specimen-oujda-verso.png",
    nowIso,
    explicitSpecimenPayload: {
      registrationNumber: "48120",
      arabicLetter: "\u0623",
      prefectureCode: 48,
      make: "DACIA",
      modelType: "SANDERO STEPWAY",
      vin: "UU1B5220X0000000?",
      // intentionally low confidence / OCR '?' typo
      firstRegistrationDate: "2021-05-14",
      vehicleCategory: "normal_car",
      holderFullName: "MOHAMED EL AMRANI",
      holderAddress: "Quartier Lazaret, Oujda (adresse non contraignante)",
      plateFormatHint: "car-front"
    },
    engineLabel: "SPECIMEN_DEMO_EXTRACTOR"
  });
  const reviewed1 = {
    ...fieldsFromExtraction(ext1),
    vin: "UU1B5220X00000009"
    // corrected by customer/operator
  };
  const diffs1 = computeManualFieldDiffs(ext1, reviewed1, "customer", nowIso);
  const regionCheck1 = evaluateRegionConsistency({
    derivedPrefectureCode: 48,
    selectedRegionId: "oriental",
    selectedPrefectureCode: 48,
    allowRegulatoryOverride: ALLOW_REGULATORY_OVERRIDE,
    checkedAt: nowIso
  });
  const ext2 = runCarteGriseExtraction({
    rectoFileName: "specimen-berkane-v2.png",
    nowIso: "2026-12-27T14:00:00.000Z",
    explicitSpecimenPayload: {
      registrationNumber: "12540",
      arabicLetter: "\u0628",
      prefectureCode: 53,
      make: "RENAULT",
      modelType: "CLIO 5",
      firstRegistrationDate: "2023-02-10",
      vehicleCategory: "normal_car",
      holderFullName: "FATIMA ZAHRA BERRADA",
      plateFormatHint: "car-front"
    },
    engineLabel: "SPECIMEN_DEMO_EXTRACTOR"
  });
  const reviewed2 = fieldsFromExtraction(ext2);
  const regionCheck2 = evaluateRegionConsistency({
    derivedPrefectureCode: 53,
    selectedRegionId: "oriental",
    selectedPrefectureCode: 53,
    allowRegulatoryOverride: ALLOW_REGULATORY_OVERRIDE,
    checkedAt: "2026-12-27T14:05:00.000Z"
  });
  return [
    {
      id: "CG-PILOT-001",
      dataOrigin: "MOCK_PILOT_DATA",
      status: "REVIEW_REQUIRED",
      rectoFile: {
        id: "cgf-pilot-001-r",
        side: "recto",
        originalName: "specimen-oujda-recto.png",
        mimeType: "image/png",
        sizeBytes: 184320,
        storageKey: "cg-pilot-001-recto.png",
        sha256: "demo-sha256-recto-001",
        status: "REVIEW_REQUIRED",
        version: 1,
        uploadedAt: nowIso,
        replacedByFileId: null,
        retentionExpiresAt: retentionExp,
        purgedAt: null
      },
      versoFile: {
        id: "cgf-pilot-001-v",
        side: "verso",
        originalName: "specimen-oujda-verso.png",
        mimeType: "image/png",
        sizeBytes: 162100,
        storageKey: "cg-pilot-001-verso.png",
        sha256: "demo-sha256-verso-001",
        status: "REVIEW_REQUIRED",
        version: 1,
        uploadedAt: nowIso,
        replacedByFileId: null,
        retentionExpiresAt: retentionExp,
        purgedAt: null
      },
      fileHistory: [],
      ocrExtraction: ext1,
      reviewedFields: reviewed1,
      manuallyCorrectedFields: diffs1,
      regionCheck: regionCheck1,
      vehicleHolder: {
        fullName: "MOHAMED EL AMRANI",
        address: "Quartier Lazaret, Oujda (adresse non contraignante)",
        source: "carte_grise"
      },
      requester: {
        isDifferentFromHolder: true,
        fullName: "Youssef El Amrani (Mandataire familial)",
        phone: "+212 6 00 00 11 22",
        email: "youssef.pilot@example.test",
        relationship: "Fils / Mandataire familial"
      },
      recipient: {
        isDifferentFromRequester: true,
        fullName: "Garage Al-Qods R\xE9ception",
        phone: "+212 5 36 00 00 99",
        city: "Oujda",
        address: "Bd Allal El Fassi, Oujda (exemple d\xE9mo)"
      },
      rejectionReason: null,
      reviewedBy: null,
      reviewedAt: null,
      retentionDays,
      retentionExpiresAt: retentionExp,
      orderId: "BK-2026-DEMO1",
      orderPriceSnapshotHash: "snap-demo-001",
      auditTrail: [
        {
          id: "aud-cg-001-b",
          timestamp: nowIso,
          actor: "Youssef El Amrani",
          role: "customer",
          action: "Correction manuelle avant soumission",
          fromStatus: "REVIEW_REQUIRED",
          toStatus: "REVIEW_REQUIRED",
          diffSummary: "1 champ corrig\xE9 : N\xB0 de ch\xE2ssis (VIN)",
          fieldDiffs: diffs1
        },
        {
          id: "aud-cg-001-a",
          timestamp: nowIso,
          actor: "Syst\xE8me BLAKTY",
          role: "system",
          action: "Import carte grise (recto + verso)",
          fromStatus: "UPLOADED",
          toStatus: "REVIEW_REQUIRED",
          diffSummary: "Dossier MOCK_PILOT_DATA cr\xE9\xE9 hors racine publique."
        }
      ],
      createdAt: nowIso,
      updatedAt: nowIso
    },
    {
      id: "CG-PILOT-002",
      dataOrigin: "MOCK_PILOT_DATA",
      status: "VERIFIED",
      rectoFile: {
        id: "cgf-pilot-002-r2",
        side: "recto",
        originalName: "specimen-berkane-v2.png",
        mimeType: "image/png",
        sizeBytes: 210400,
        storageKey: "cg-pilot-002-recto-v2.png",
        sha256: "demo-sha256-recto-002-v2",
        status: "VERIFIED",
        version: 2,
        uploadedAt: "2026-12-27T14:02:00.000Z",
        replacedByFileId: null,
        retentionExpiresAt: retentionExp,
        purgedAt: null
      },
      versoFile: null,
      fileHistory: [
        {
          id: "cgf-pilot-002-r1",
          side: "recto",
          originalName: "specimen-berkane-v1-flou.png",
          mimeType: "image/png",
          sizeBytes: 145e3,
          storageKey: "cg-pilot-002-recto-v1.png",
          sha256: "demo-sha256-recto-002-v1",
          status: "REPLACED",
          version: 1,
          uploadedAt: "2026-12-27T13:55:00.000Z",
          replacedByFileId: "cgf-pilot-002-r2",
          retentionExpiresAt: retentionExp,
          purgedAt: null
        }
      ],
      ocrExtraction: ext2,
      reviewedFields: reviewed2,
      manuallyCorrectedFields: [],
      regionCheck: regionCheck2,
      vehicleHolder: {
        fullName: "FATIMA ZAHRA BERRADA",
        address: null,
        source: "carte_grise"
      },
      requester: {
        isDifferentFromHolder: false,
        fullName: "FATIMA ZAHRA BERRADA",
        phone: "+212 6 00 00 33 44",
        email: "berrada.pilot@example.test",
        relationship: "titulaire"
      },
      recipient: null,
      rejectionReason: null,
      reviewedBy: "Op\xE9rateur KYC",
      reviewedAt: "2026-12-27T14:20:00.000Z",
      retentionDays,
      retentionExpiresAt: retentionExp,
      orderId: "BK-2026-DEMO2",
      orderPriceSnapshotHash: "snap-demo-002",
      auditTrail: [
        {
          id: "aud-cg-002-b",
          timestamp: "2026-12-27T14:20:00.000Z",
          actor: "Op\xE9rateur KYC",
          role: "operator_kyc",
          action: "Validation documentaire",
          fromStatus: "REVIEW_REQUIRED",
          toStatus: "VERIFIED",
          diffSummary: "Document lisible, correspondance code 53 (Berkane) confirm\xE9e."
        },
        {
          id: "aud-cg-002-a",
          timestamp: "2026-12-27T14:02:00.000Z",
          actor: "FATIMA ZAHRA BERRADA",
          role: "customer",
          action: "Remplacement recto (v1 \u2192 v2)",
          fromStatus: "REVIEW_REQUIRED",
          toStatus: "REVIEW_REQUIRED",
          diffSummary: "specimen-berkane-v1-flou.png marqu\xE9 REPLACED \u2192 specimen-berkane-v2.png"
        }
      ],
      createdAt: "2026-12-27T13:55:00.000Z",
      updatedAt: "2026-12-27T14:20:00.000Z"
    }
  ];
}
function mountCarteGriseRoutes(deps) {
  const {
    app,
    allowDisk,
    allowRegulatoryOverride = ALLOW_REGULATORY_OVERRIDE,
    signToken,
    verifyToken,
    isAdminTokenActive,
    resolveVaultPath,
    requireAuth,
    requireRoles,
    getRetentionDays,
    recordAudit
  } = deps;
  const cgStore = {
    dossiers: buildSeedDossiers(getRetentionDays())
  };
  function persistPrivateFile(dossierId, side, payload, version) {
    const mimeType = String(payload.mimeType ?? "").toLowerCase();
    const originalName = path.basename(String(payload.fileName ?? `carte-grise-${side}`)).slice(0, 120);
    const b64 = String(payload.contentBase64 ?? "").replace(/^data:[^;]+;base64,/, "");
    if (!ALLOWED_KYC_MIME_TYPES.includes(mimeType)) {
      return { ok: false, error: `Format non autoris\xE9 pour ${side} (JPG, PNG ou PDF uniquement).` };
    }
    const bytes = Buffer.from(b64, "base64");
    if (bytes.length === 0 || bytes.length > MAX_KYC_BYTES) {
      return { ok: false, error: `Taille invalide pour ${side} (max 10 Mo).` };
    }
    if (!verifyMagicBytes(bytes, mimeType)) {
      return { ok: false, error: `Signature binaire invalide pour ${side} (contenu non conforme au type d\xE9clar\xE9).` };
    }
    const ext = mimeType === "application/pdf" ? "pdf" : mimeType === "image/png" ? "png" : "jpg";
    const storageKey = `cg-${dossierId.toLowerCase()}-${side}-v${version}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const resolved = resolveVaultPath(storageKey);
    if (!resolved) {
      return { ok: false, error: "Cl\xE9 de stockage priv\xE9e refus\xE9e." };
    }
    if (allowDisk) {
      fs.writeFileSync(resolved, bytes);
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const days = getRetentionDays();
    const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
    return {
      ok: true,
      record: {
        id: `cgf-${crypto.randomBytes(5).toString("hex")}`,
        side,
        originalName,
        mimeType,
        sizeBytes: bytes.length,
        storageKey,
        sha256,
        status: "UPLOADED",
        version,
        uploadedAt: nowIso,
        replacedByFileId: null,
        retentionExpiresAt: new Date(Date.now() + days * 864e5).toISOString(),
        purgedAt: null
      }
    };
  }
  function findDossierFile(dossier, fileId) {
    if (dossier.rectoFile?.id === fileId) return dossier.rectoFile;
    if (dossier.versoFile?.id === fileId) return dossier.versoFile;
    return dossier.fileHistory.find((f) => f.id === fileId) ?? null;
  }
  async function requireDossierTokenOrAdmin(req, dossierId) {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      const adminPayload = await verifyToken(authHeader.slice(7));
      if (adminPayload && ["admin", "operator_kyc", "readonly"].includes(adminPayload.role) && isAdminTokenActive(adminPayload)) {
        return true;
      }
    }
    const dToken = String(req.headers["x-dossier-token"] ?? "");
    if (!dToken) return false;
    const payload = await verifyToken(dToken);
    return Boolean(payload && payload.kind === "cg_dossier" && payload.dossierId === dossierId);
  }
  app.post("/api/carte-grise/dossiers", async (req, res) => {
    const body = req.body ?? {};
    const rectoPayload = body.recto;
    const versoPayload = body.verso;
    if (!rectoPayload?.contentBase64 || !rectoPayload?.mimeType) {
      res.status(400).json({ error: "Le recto de la carte grise est obligatoire pour cr\xE9er un dossier." });
      return;
    }
    const dossierId = `CG-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const rectoSaved = persistPrivateFile(dossierId, "recto", rectoPayload, 1);
    if (!rectoSaved.ok) {
      res.status(400).json({ error: rectoSaved.error });
      return;
    }
    let versoRecord = null;
    if (versoPayload?.contentBase64 && versoPayload?.mimeType) {
      const versoSaved = persistPrivateFile(dossierId, "verso", versoPayload, 1);
      if (!versoSaved.ok) {
        res.status(400).json({ error: versoSaved.error });
        return;
      }
      versoRecord = versoSaved.record;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const isSpecimen = Boolean(body.useDemoSpecimen);
    const extraction = runCarteGriseExtraction({
      rectoFileName: rectoSaved.record.originalName,
      versoFileName: versoRecord?.originalName ?? null,
      nowIso,
      explicitSpecimenPayload: isSpecimen ? {
        registrationNumber: "48120",
        arabicLetter: "\u0623",
        prefectureCode: 48,
        make: "DACIA",
        modelType: "SANDERO STEPWAY",
        firstRegistrationDate: "2021-05-14",
        vehicleCategory: "normal_car",
        holderFullName: "TITULAIRE D\xC9MO (\xC0 V\xC9RIFIER)",
        holderAddress: "Oujda (adresse non contraignante)",
        plateFormatHint: "car-front"
      } : void 0
    });
    const reviewed = fieldsFromExtraction(extraction);
    const regionCheck = evaluateRegionConsistency({
      derivedPrefectureCode: reviewed.prefectureCode,
      selectedRegionId: reviewed.administrativeRegionId ?? "oriental",
      selectedPrefectureCode: reviewed.prefectureCode,
      allowRegulatoryOverride,
      checkedAt: nowIso
    });
    const days = getRetentionDays();
    const dossier = {
      id: dossierId,
      dataOrigin: isSpecimen ? "MOCK_PILOT_DATA" : "LIVE",
      status: "REVIEW_REQUIRED",
      rectoFile: { ...rectoSaved.record, status: "REVIEW_REQUIRED" },
      versoFile: versoRecord ? { ...versoRecord, status: "REVIEW_REQUIRED" } : null,
      fileHistory: [],
      ocrExtraction: extraction,
      reviewedFields: reviewed,
      manuallyCorrectedFields: [],
      regionCheck,
      vehicleHolder: {
        fullName: reviewed.holderFullName,
        address: reviewed.holderAddress,
        source: "carte_grise"
      },
      requester: {
        isDifferentFromHolder: false,
        fullName: "",
        phone: "",
        email: "",
        relationship: "titulaire"
      },
      recipient: null,
      rejectionReason: null,
      reviewedBy: null,
      reviewedAt: null,
      retentionDays: days,
      retentionExpiresAt: new Date(Date.now() + days * 864e5).toISOString(),
      orderId: null,
      orderPriceSnapshotHash: null,
      auditTrail: [
        {
          id: `aud-${crypto.randomBytes(4).toString("hex")}`,
          timestamp: nowIso,
          actor: "Client BLAKTY",
          role: "customer",
          action: "Import & analyse carte grise",
          fromStatus: "UPLOADED",
          toStatus: "REVIEW_REQUIRED",
          diffSummary: `Stockage priv\xE9 (${versoRecord ? "recto + verso" : "recto seul"}). Statut extraction : ${extraction.status}.`
        }
      ],
      createdAt: nowIso,
      updatedAt: nowIso
    };
    cgStore.dossiers.unshift(dossier);
    const dossierToken = await signToken({
      kind: "cg_dossier",
      dossierId: dossier.id,
      exp: Date.now() + 2 * 3600 * 1e3
    });
    recordAudit({
      actor: "Parcours Client",
      role: "customer",
      category: "kyc",
      action: "Cr\xE9ation dossier carte grise priv\xE9",
      target: dossier.id,
      details: `${rectoSaved.record.originalName}${versoRecord ? ` + ${versoRecord.originalName}` : ""} (hors racine publique).`,
      severity: "info"
    });
    res.status(201).json({ dossier, dossierToken });
  });
  app.post("/api/carte-grise/dossiers/:id/replace", async (req, res) => {
    const idx = cgStore.dossiers.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Dossier carte grise introuvable." });
      return;
    }
    if (!await requireDossierTokenOrAdmin(req, req.params.id)) {
      res.status(403).json({ error: "Acc\xE8s priv\xE9 refus\xE9 : jeton dossier invalide." });
      return;
    }
    const current = cgStore.dossiers[idx];
    if (current.status === "VERIFIED") {
      recordAudit({
        actor: req.session?.displayName ?? "Porteur dossierToken",
        role: req.session?.role ?? "customer",
        category: "kyc",
        action: "Tentative /replace refus\xE9e (dossier VERIFIED)",
        target: current.id,
        details: "Dossier verrouill\xE9 apr\xE8s validation VERIFIED (immuabilit\xE9 AUD-13).",
        severity: "warning"
      });
      res.status(409).json({ error: "Dossier d\xE9j\xE0 VERIFIED : remplacement interdit." });
      return;
    }
    const side = req.body?.side === "verso" ? "verso" : "recto";
    const filePayload = req.body?.file;
    if (!filePayload?.contentBase64 || !filePayload?.mimeType) {
      res.status(400).json({ error: "Fichier de remplacement manquant." });
      return;
    }
    const prevVersion = (side === "recto" ? current.rectoFile?.version : current.versoFile?.version) ?? 0;
    const saved = persistPrivateFile(current.id, side, filePayload, prevVersion + 1);
    if (!saved.ok) {
      res.status(400).json({ error: saved.error });
      return;
    }
    const updated = replaceCarteGriseFile(
      current,
      side,
      saved.record,
      req.session?.displayName ?? "Client BLAKTY",
      req.session?.role ?? "customer"
    );
    cgStore.dossiers[idx] = updated;
    recordAudit({
      actor: req.session?.displayName ?? "Client BLAKTY",
      role: req.session?.role ?? "customer",
      category: "kyc",
      action: `Remplacement ${side} (REPLACED)`,
      target: current.id,
      details: `Nouvelle version v${prevVersion + 1} stock\xE9e ; ancienne version archiv\xE9e REPLACED.`,
      severity: "info"
    });
    res.json({ dossier: updated });
  });
  app.patch("/api/carte-grise/dossiers/:id/review", async (req, res) => {
    const idx = cgStore.dossiers.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: "Dossier carte grise introuvable." });
      return;
    }
    if (!await requireDossierTokenOrAdmin(req, req.params.id)) {
      res.status(403).json({ error: "Acc\xE8s priv\xE9 refus\xE9 : jeton dossier invalide." });
      return;
    }
    const current = cgStore.dossiers[idx];
    if (current.status === "VERIFIED") {
      recordAudit({
        actor: req.session?.displayName ?? "Porteur dossierToken",
        role: req.session?.role ?? "customer",
        category: "kyc",
        action: "Tentative /review refus\xE9e (dossier VERIFIED)",
        target: current.id,
        details: "Dossier verrouill\xE9 apr\xE8s validation VERIFIED (immuabilit\xE9 AUD-13).",
        severity: "warning"
      });
      res.status(409).json({ error: "Dossier d\xE9j\xE0 VERIFIED : modification des champs interdite." });
      return;
    }
    const body = req.body ?? {};
    if (typeof body.orderId === "string" && body.orderId !== current.orderId) {
      recordAudit({
        actor: req.session?.displayName ?? "Porteur dossierToken",
        role: req.session?.role ?? "customer",
        category: "kyc",
        action: "Tentative de modification orderId ignor\xE9e",
        target: current.id,
        details: "orderId est assign\xE9 exclusivement c\xF4t\xE9 serveur (AUD-13).",
        severity: "warning"
      });
    }
    const reviewedFields = {
      ...current.reviewedFields,
      ...body.reviewedFields ?? {}
    };
    const selectedRegionId = String(body.selectedRegionId ?? current.regionCheck.selectedRegionId);
    const selectedPrefectureCode = body.selectedPrefectureCode === null || body.selectedPrefectureCode === void 0 ? current.regionCheck.selectedPrefectureCode : Number(body.selectedPrefectureCode);
    const regionCheck = evaluateRegionConsistency({
      derivedPrefectureCode: reviewedFields.prefectureCode,
      selectedRegionId,
      selectedPrefectureCode,
      allowRegulatoryOverride,
      overrideReason: typeof body.overrideReason === "string" ? body.overrideReason : null
    });
    if (body.enforceRegionCheck && regionCheck.blocked) {
      res.status(422).json({
        error: regionCheck.messageFr,
        regionCheck
      });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const diffs = computeManualFieldDiffs(
      current.ocrExtraction,
      reviewedFields,
      req.session ? "operator" : "customer",
      nowIso
    );
    const requesterInput = {
      isDifferentFromHolder: Boolean(body.requester?.isDifferentFromHolder),
      fullName: String(body.requester?.fullName ?? current.requester.fullName),
      phone: String(body.requester?.phone ?? current.requester.phone),
      email: String(body.requester?.email ?? current.requester.email),
      relationship: String(body.requester?.relationship ?? current.requester.relationship)
    };
    const recipientInput = body.recipient ? {
      isDifferentFromRequester: Boolean(body.recipient.isDifferentFromRequester),
      fullName: String(body.recipient.fullName ?? ""),
      phone: String(body.recipient.phone ?? ""),
      city: String(body.recipient.city ?? ""),
      address: String(body.recipient.address ?? "")
    } : current.recipient;
    const parties = buildSeparatedOrderParties({
      reviewedFields,
      requesterInput,
      recipientInput
    });
    const auditEntry = {
      id: `aud-${crypto.randomBytes(4).toString("hex")}`,
      timestamp: nowIso,
      actor: req.session?.displayName ?? "Client BLAKTY",
      role: req.session?.role ?? "customer",
      action: "Mise \xE0 jour revue v\xE9hicule / r\xE9gion / parties",
      fromStatus: current.status,
      toStatus: current.status,
      diffSummary: diffs.length > 0 ? `${diffs.length} champ(s) modifi\xE9(s) : ${diffs.map((d) => d.labelFr).join(", ")}` : `Contr\xF4le r\xE9gion : ${regionCheck.status}`,
      fieldDiffs: diffs.length > 0 ? diffs : void 0
    };
    const updated = {
      ...current,
      reviewedFields,
      manuallyCorrectedFields: diffs,
      regionCheck,
      ...parties,
      orderId: current.orderId,
      auditTrail: [auditEntry, ...current.auditTrail],
      updatedAt: nowIso
    };
    cgStore.dossiers[idx] = updated;
    res.json({ dossier: updated });
  });
  app.get("/api/carte-grise/dossiers/:id", async (req, res) => {
    const dossier = cgStore.dossiers.find((d) => d.id === req.params.id);
    if (!dossier) {
      res.status(404).json({ error: "Dossier introuvable." });
      return;
    }
    if (!await requireDossierTokenOrAdmin(req, req.params.id)) {
      res.status(403).json({ error: "Acc\xE8s priv\xE9 refus\xE9 : authentification requise." });
      return;
    }
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ dossier });
  });
  app.get(
    "/api/admin/vehicle-documents",
    requireAuth,
    requireRoles(["admin", "operator_kyc", "readonly"]),
    (req, res) => {
      const status = String(req.query.status ?? "ALL");
      const q = String(req.query.q ?? "").trim().toLowerCase();
      const filtered = cgStore.dossiers.filter((d) => {
        if (status !== "ALL" && d.status !== status) return false;
        if (!q) return true;
        return `${d.id} ${d.orderId ?? ""} ${d.reviewedFields.registrationNumber ?? ""} ${d.vehicleHolder.fullName ?? ""} ${d.requester.fullName ?? ""}`.toLowerCase().includes(q);
      });
      res.setHeader("Cache-Control", "private, no-store");
      res.json({
        dossiers: filtered,
        allowRegulatoryOverride
      });
    }
  );
  app.post(
    "/api/admin/vehicle-documents/:id/signed-url",
    requireAuth,
    requireRoles(["admin", "operator_kyc"]),
    async (req, res) => {
      const dossier = cgStore.dossiers.find((d) => d.id === req.params.id);
      if (!dossier) {
        res.status(404).json({ error: "Dossier introuvable." });
        return;
      }
      const fileId = String(req.body?.fileId ?? "");
      const file = fileId ? findDossierFile(dossier, fileId) : dossier.rectoFile;
      if (!file || file.purgedAt) {
        res.status(404).json({ error: "Fichier introuvable ou purg\xE9." });
        return;
      }
      const ttlSeconds = 120;
      const expiresAt = Date.now() + ttlSeconds * 1e3;
      const token = await signToken({
        kind: "carte_grise_file",
        orderId: dossier.id,
        docId: file.id,
        storageKey: file.storageKey,
        exp: expiresAt
      });
      recordAudit({
        actor: req.session.displayName,
        role: req.session.role,
        category: "kyc",
        action: "URL sign\xE9e temporaire document v\xE9hicule",
        target: dossier.id,
        details: `Acc\xE8s priv\xE9 \xE9mis pour ${file.side} v${file.version} (${file.originalName}, TTL ${ttlSeconds}s).`,
        severity: "info"
      });
      res.json({
        url: `/api/kyc/signed/${encodeURIComponent(token)}`,
        fileId: file.id,
        originalName: file.originalName,
        mimeType: file.mimeType,
        side: file.side,
        status: file.status,
        ttlSeconds,
        expiresAt: new Date(expiresAt).toISOString()
      });
    }
  );
  app.post(
    "/api/admin/vehicle-documents/:id/transition",
    requireAuth,
    requireRoles(["admin", "operator_kyc"]),
    (req, res) => {
      const dossier = cgStore.dossiers.find((d) => d.id === req.params.id);
      if (!dossier) {
        res.status(404).json({ error: "Dossier introuvable." });
        return;
      }
      const nextStatus = String(req.body?.status ?? "");
      const reason = String(req.body?.reason ?? "").trim();
      const validStatuses = [
        "UPLOADED",
        "PROCESSING",
        "REVIEW_REQUIRED",
        "VERIFIED",
        "REJECTED",
        "REPLACED"
      ];
      if (!validStatuses.includes(nextStatus)) {
        res.status(400).json({ error: "Statut documentaire invalide." });
        return;
      }
      if (!isValidCarteGriseTransition(dossier.status, nextStatus)) {
        res.status(400).json({ error: `Transition non autoris\xE9e : ${dossier.status} \u2192 ${nextStatus}.` });
        return;
      }
      if (nextStatus === "REJECTED" && reason.length < 4) {
        res.status(400).json({ error: "Motif de rejet obligatoire (minimum 4 caract\xE8res)." });
        return;
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const prevStatus = dossier.status;
      dossier.status = nextStatus;
      dossier.reviewedBy = req.session.displayName;
      dossier.reviewedAt = nowIso;
      dossier.rejectionReason = nextStatus === "REJECTED" ? reason : null;
      if (dossier.rectoFile) dossier.rectoFile.status = nextStatus;
      if (dossier.versoFile) dossier.versoFile.status = nextStatus;
      dossier.updatedAt = nowIso;
      dossier.auditTrail.unshift({
        id: `aud-${crypto.randomBytes(4).toString("hex")}`,
        timestamp: nowIso,
        actor: req.session.displayName,
        role: req.session.role,
        action: `Transition ${prevStatus} \u2192 ${nextStatus}`,
        fromStatus: prevStatus,
        toStatus: nextStatus,
        diffSummary: reason || "D\xE9cision op\xE9rateur enregistr\xE9e."
      });
      recordAudit({
        actor: req.session.displayName,
        role: req.session.role,
        category: "kyc",
        action: `Document v\xE9hicule \u2192 ${nextStatus}`,
        target: dossier.id,
        details: reason || `Statut chang\xE9 de ${prevStatus} \xE0 ${nextStatus}.`,
        severity: nextStatus === "VERIFIED" ? "success" : nextStatus === "REJECTED" ? "danger" : "info"
      });
      res.json({ dossier });
    }
  );
  app.post(
    "/api/admin/vehicle-documents/:id/purge",
    requireAuth,
    requireRoles(["admin"]),
    (req, res) => {
      const dossier = cgStore.dossiers.find((d) => d.id === req.params.id);
      if (!dossier) {
        res.status(404).json({ error: "Dossier introuvable." });
        return;
      }
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const allFiles = [dossier.rectoFile, dossier.versoFile, ...dossier.fileHistory].filter(
        (f) => Boolean(f)
      );
      for (const f of allFiles) {
        const resolved = resolveVaultPath(f.storageKey);
        if (allowDisk && resolved && fs.existsSync(resolved)) {
          fs.unlinkSync(resolved);
        }
        f.purgedAt = nowIso;
      }
      dossier.auditTrail.unshift({
        id: `aud-${crypto.randomBytes(4).toString("hex")}`,
        timestamp: nowIso,
        actor: req.session.displayName,
        role: req.session.role,
        action: "Purge priv\xE9e Loi 09-08",
        fromStatus: dossier.status,
        toStatus: dossier.status,
        diffSummary: `${allFiles.length} fichier(s) purg\xE9(s) conform\xE9ment \xE0 la politique de r\xE9tention (${dossier.retentionDays} j).`
      });
      dossier.updatedAt = nowIso;
      recordAudit({
        actor: req.session.displayName,
        role: req.session.role,
        category: "kyc",
        action: "Purge dossier carte grise (Loi 09-08)",
        target: dossier.id,
        details: `${allFiles.length} fichier(s) supprim\xE9(s) du coffre priv\xE9.`,
        severity: "warning"
      });
      res.json({ dossier, purgedCount: allFiles.length });
    }
  );
  return { cgStore };
}

// server/partnerNetworkRoutes.ts
import crypto3 from "node:crypto";
import fs2 from "node:fs";
import path2 from "node:path";

// server/security.ts
import crypto2 from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";
import { SignJWT, jwtVerify } from "jose";
import pino from "pino";
var logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
  redact: {
    paths: [
      "req.headers.authorization",
      'req.headers["x-dossier-token"]',
      "*.password",
      "*.email",
      "*.phone",
      "*.whatsapp",
      "*.customerPhone",
      "*.kycDocName",
      "*.handoffPin",
      "*.handoffPinHash",
      "*.contentBase64",
      "*.kycFileBase64",
      "*.base64"
    ],
    censor: "[REDACTED]"
  },
  base: { service: "blakty-api" },
  timestamp: pino.stdTimeFunctions.isoTime
});
function hashSecretScrypt(secret, existingSalt) {
  const salt = existingSalt ?? crypto2.randomBytes(16).toString("hex");
  const hash = crypto2.scryptSync(secret, salt, 64).toString("hex");
  return { salt, hash };
}
function safeEqualStr(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto2.timingSafeEqual(bufA, bufB);
}
function verifySecretScrypt(secret, salt, expectedHash) {
  const { hash } = hashSecretScrypt(secret, salt);
  return safeEqualStr(hash, expectedHash);
}
function generateOrderId(existingIds, year = (/* @__PURE__ */ new Date()).getFullYear(), prefix = "BK") {
  const taken = existingIds instanceof Set ? existingIds : new Set(existingIds);
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const candidate = `${prefix}-${year}-${crypto2.randomInt(1e3, 1e4)}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${prefix}-${year}-${crypto2.randomBytes(4).toString("hex").toUpperCase()}`;
}
function computeServerKycRequired(plate) {
  const format = String(plate?.format ?? "car-front").toLowerCase();
  const regulatedFormats = /* @__PURE__ */ new Set(["car-front", "car-rear", "moto", "special"]);
  if (regulatedFormats.has(format)) {
    return true;
  }
  return true;
}
function resolveRetentionKycDays(env = process.env) {
  const raw = env.RETENTION_KYC_DAYS?.trim();
  if (raw) {
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 7 || parsed > 365) {
      throw new Error(
        `RETENTION_KYC_DAYS invalide ("${raw}"). Attendu : entier entre 7 et 365.`
      );
    }
    return { days: parsed, source: "env", legalStatus: "TODO_LEGAL" };
  }
  if (env.NODE_ENV === "production") {
    throw new Error(
      "TODO_LEGAL: RETENTION_KYC_DAYS est obligatoire en production (aucune valeur par d\xE9faut implicite tant que la dur\xE9e l\xE9gale CNDP n\u2019est pas tranch\xE9e)."
    );
  }
  return { days: 0, source: "todo_legal_dev_unset", legalStatus: "TODO_LEGAL" };
}
function parseIpv4Int(host) {
  if (net.isIPv4(host)) {
    const parts = host.split(".").map(Number);
    return (parts[0] << 24 >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3] >>> 0;
  }
  if (/^0x[0-9a-f]+$/i.test(host)) {
    const num = Number.parseInt(host, 16);
    if (Number.isInteger(num) && num >= 0 && num <= 4294967295) return num >>> 0;
  }
  if (/^\d+$/.test(host)) {
    const num = Number(host);
    if (Number.isInteger(num) && num >= 0 && num <= 4294967295) return num >>> 0;
  }
  if (/^0\d+(\.\d+){1,3}$/.test(host)) {
    return 0;
  }
  return null;
}
function isBlockedIp(ipRaw) {
  const ip = ipRaw.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (ip.startsWith("::ffff:")) {
    const tail = ip.slice("::ffff:".length);
    if (net.isIPv4(tail)) {
      return isBlockedIp(tail);
    }
    const hexParts = tail.split(":");
    if (hexParts.length === 2 && hexParts.every((p) => /^[0-9a-f]{1,4}$/.test(p))) {
      const high = Number.parseInt(hexParts[0], 16);
      const low = Number.parseInt(hexParts[1], 16);
      const ipv4 = `${high >> 8 & 255}.${high & 255}.${low >> 8 & 255}.${low & 255}`;
      return isBlockedIp(ipv4);
    }
    return true;
  }
  const v4 = parseIpv4Int(ip);
  if (v4 !== null) {
    const a = v4 >>> 24 & 255;
    const b = v4 >>> 16 & 255;
    if (a === 0) return true;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    if (ip === "::" || ip === "::1") return true;
    const normalized = ip.split("%")[0];
    const firstHextet = Number.parseInt(normalized.split(":")[0] || "0", 16);
    if ((firstHextet & 65024) === 64512) return true;
    if ((firstHextet & 65472) === 65152) return true;
    if ((firstHextet & 65280) === 65280) return true;
    return false;
  }
  return false;
}
function isValidWebhookUrlSync(raw, allowlistEnv) {
  if (!raw.trim()) return true;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    if (u.username || u.password) return false;
    const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal")) {
      return false;
    }
    const allowlist = (allowlistEnv ?? process.env.WEBHOOK_ALLOWLIST_HOSTS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (allowlist.length > 0 && !allowlist.includes(host)) {
      return false;
    }
    if (net.isIP(host) || /^0x[0-9a-f]+$/i.test(host) || /^\d+$/.test(host) || /^0\d+(\.\d+){1,3}$/.test(host)) {
      if (isBlockedIp(host)) return false;
    }
    return true;
  } catch {
    return false;
  }
}
async function isValidWebhookUrl(raw, options = {}) {
  if (!raw.trim()) return true;
  if (!isValidWebhookUrlSync(raw, options.allowlistHosts)) return false;
  const u = new URL(raw);
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (net.isIP(host)) {
    return !isBlockedIp(host);
  }
  const lookup = options.lookupFn ?? ((h) => dns.lookup(h, { all: true }));
  try {
    const records = await lookup(host);
    if (!records || records.length === 0) return false;
    return records.every((rec) => !isBlockedIp(rec.address));
  } catch {
    return false;
  }
}
var JWT_ISSUER = "blakty-api";
var JWT_AUDIENCE = "blakty-client";
var JWT_KID = "blakty-hmac-v1";
var JwtTokenService = class {
  // jti -> expMs
  constructor(secret) {
    this.revoked = /* @__PURE__ */ new Map();
    this.key = new TextEncoder().encode(secret);
  }
  pruneRevoked() {
    const now = Date.now();
    for (const [jti, exp] of this.revoked.entries()) {
      if (exp <= now) this.revoked.delete(jti);
    }
  }
  revoke(jti, expMs) {
    this.pruneRevoked();
    this.revoked.set(jti, expMs);
  }
  isRevoked(jti) {
    if (!jti) return false;
    this.pruneRevoked();
    return this.revoked.has(jti);
  }
  async sign(payload) {
    const nowSec = Math.floor(Date.now() / 1e3);
    const rawExp = typeof payload.exp === "number" ? payload.exp : Date.now() + 8 * 3600 * 1e3;
    const expSec = rawExp > 1e12 ? Math.floor(rawExp / 1e3) : Math.floor(rawExp);
    const jti = typeof payload.jti === "string" && payload.jti ? payload.jti : crypto2.randomUUID();
    return new SignJWT({ ...payload, exp: expSec, jti }).setProtectedHeader({ alg: "HS256", typ: "JWT", kid: JWT_KID }).setIssuedAt(nowSec).setIssuer(JWT_ISSUER).setAudience(JWT_AUDIENCE).setJti(jti).setExpirationTime(expSec).sign(this.key);
  }
  async verify(token) {
    if (!token || typeof token !== "string") return null;
    try {
      const { payload, protectedHeader } = await jwtVerify(token, this.key, {
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
        typ: "JWT"
      });
      if (typeof payload.exp !== "number") return null;
      if (protectedHeader.kid && protectedHeader.kid !== JWT_KID) return null;
      if (this.isRevoked(payload.jti)) return null;
      return payload;
    } catch {
      return null;
    }
  }
};
var LruTtlCache = class {
  constructor(maxEntries = 500, sweepIntervalMs = 6e4) {
    this.map = /* @__PURE__ */ new Map();
    this.maxEntries = maxEntries;
    if (sweepIntervalMs > 0) {
      this.sweepTimer = setInterval(() => this.sweepExpired(), sweepIntervalMs);
      this.sweepTimer.unref?.();
    }
  }
  get(key) {
    const entry = this.map.get(key);
    if (!entry) return void 0;
    if (entry.expiresAt <= Date.now()) {
      this.map.delete(key);
      return void 0;
    }
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }
  set(key, value, ttlMs) {
    if (this.map.has(key)) {
      this.map.delete(key);
    }
    this.map.set(key, { value, expiresAt: Date.now() + ttlMs });
    while (this.map.size > this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey === void 0) break;
      this.map.delete(oldestKey);
    }
  }
  sweepExpired() {
    const now = Date.now();
    let removed = 0;
    for (const [k, v] of this.map.entries()) {
      if (v.expiresAt <= now) {
        this.map.delete(k);
        removed += 1;
      }
    }
    return removed;
  }
  get size() {
    return this.map.size;
  }
  dispose() {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
  }
};
var PinAttemptLimiter = class {
  constructor(maxAttempts = 5, lockMs = 15 * 60 * 1e3) {
    this.attempts = /* @__PURE__ */ new Map();
    this.maxAttempts = maxAttempts;
    this.lockMs = lockMs;
  }
  key(partnerId, orderId) {
    return `${partnerId}::${orderId}`;
  }
  isLocked(partnerId, orderId) {
    const rec = this.attempts.get(this.key(partnerId, orderId));
    if (!rec) return false;
    if (rec.lockedUntil > Date.now()) return true;
    if (rec.lockedUntil > 0 && rec.lockedUntil <= Date.now()) {
      this.attempts.delete(this.key(partnerId, orderId));
    }
    return false;
  }
  recordFailure(partnerId, orderId) {
    const k = this.key(partnerId, orderId);
    const now = Date.now();
    const prev = this.attempts.get(k);
    const count = prev && prev.lockedUntil <= now ? prev.count + 1 : 1;
    if (count >= this.maxAttempts) {
      this.attempts.set(k, { count, lockedUntil: now + this.lockMs });
      return { locked: true, remaining: 0 };
    }
    this.attempts.set(k, { count, lockedUntil: 0 });
    return { locked: false, remaining: this.maxAttempts - count };
  }
  reset(partnerId, orderId) {
    this.attempts.delete(this.key(partnerId, orderId));
  }
};

// src/lib/partnerNetworkEngine.ts
var DEFAULT_PILOT_CONFIG = {
  pilotCities: ["Oujda", "Berkane", "Nador", "Casablanca"],
  restrictToPilotCities: false,
  defaultOfferTtlSeconds: 300,
  // 5 minutes TTL per cascading offer
  maxCascadeAttempts: 5,
  defaultCommissionRatePct: 12,
  requireVerifiedDocsForActive: true,
  requirePinOnHandoff: false,
  updatedAt: "2026-12-28T09:00:00.000Z",
  updatedBy: "Syst\xE8me initial (PILOT)"
};
var ALLOWED_NETWORK_TRANSITIONS = {
  REQUESTED: ["OFFERED", "ACCEPTED", "CANCELLED", "REJECTED"],
  OFFERED: ["ACCEPTED", "REJECTED", "EXPIRED", "CANCELLED"],
  ACCEPTED: ["IN_PRODUCTION", "CANCELLED", "DISPUTED"],
  IN_PRODUCTION: ["READY", "CANCELLED", "DISPUTED"],
  READY: ["COMPLETED", "DISPUTED", "CANCELLED"],
  COMPLETED: ["DISPUTED", "REFUNDED"],
  REJECTED: ["OFFERED", "CANCELLED"],
  EXPIRED: ["OFFERED", "CANCELLED"],
  CANCELLED: ["REFUNDED"],
  DISPUTED: ["COMPLETED", "REFUNDED", "CANCELLED"],
  REFUNDED: []
};
function validateNetworkTransition(order, nextStatus, role, note) {
  if (order.status === nextStatus) {
    return { allowed: false, error: "La commande est d\xE9j\xE0 dans ce statut." };
  }
  const allowedTargets = ALLOWED_NETWORK_TRANSITIONS[order.status] ?? [];
  if (!allowedTargets.includes(nextStatus)) {
    return {
      allowed: false,
      error: `Transition interdite : ${order.status} \u2192 ${nextStatus}.`
    };
  }
  if (role === "customer") {
    if (nextStatus === "CANCELLED" && (order.status === "REQUESTED" || order.status === "OFFERED")) {
      return { allowed: true };
    }
    if (nextStatus === "DISPUTED" && ["ACCEPTED", "IN_PRODUCTION", "READY", "COMPLETED"].includes(order.status)) {
      if (!note || note.trim().length < 4) {
        return { allowed: false, error: "Motif obligatoire (4 caract\xE8res min.) pour ouvrir un litige." };
      }
      return { allowed: true };
    }
    return { allowed: false, error: "Action r\xE9serv\xE9e \xE0 l\u2019atelier partenaire ou \xE0 l\u2019administration." };
  }
  if (role === "partner") {
    if (!["ACCEPTED", "IN_PRODUCTION", "READY", "COMPLETED", "REJECTED", "DISPUTED"].includes(nextStatus)) {
      return { allowed: false, error: "Le partenaire ne peut pas effectuer cette transition." };
    }
    if ((nextStatus === "REJECTED" || nextStatus === "DISPUTED") && (!note || note.trim().length < 4)) {
      return { allowed: false, error: "Motif obligatoire (4 caract\xE8res min.)." };
    }
    return { allowed: true };
  }
  if (["REJECTED", "CANCELLED", "DISPUTED", "REFUNDED"].includes(nextStatus) && (!note || note.trim().length < 4)) {
    return { allowed: false, error: "Motif explicite obligatoire (4 caract\xE8res min.)." };
  }
  return { allowed: true };
}
function haversineDistanceKm(a, b) {
  const R = 6371;
  const toRad = (deg) => deg * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Number((2 * R * Math.asin(Math.min(1, Math.sqrt(h)))).toFixed(2));
}
function getPartnerAvailability(partner, atDate = /* @__PURE__ */ new Date()) {
  if (partner.status !== "ACTIVE_PARTNER") return "unavailable";
  if (partner.dispatchPaused || !partner.isOpenManual) return "unavailable";
  if (partner.todayOrderCount >= partner.dailyCapacity) return "unavailable";
  const hourStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Casablanca",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hour12: false
  }).formatToParts(atDate);
  const hh = Number(hourStr.find((p) => p.type === "hour")?.value ?? atDate.getUTCHours());
  const mm = Number(hourStr.find((p) => p.type === "minute")?.value ?? atDate.getUTCMinutes());
  const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const weekday = hourStr.find((p) => p.type === "weekday")?.value ?? "Mon";
  const dayIdx = dayMap[weekday] ?? atDate.getUTCDay();
  if (partner.hours.closedDays.includes(dayIdx)) return "closed";
  const [oh, om] = partner.hours.openTime.split(":").map(Number);
  const [ch, cm] = partner.hours.closeTime.split(":").map(Number);
  const nowMin = hh * 60 + mm;
  if (nowMin < oh * 60 + om || nowMin > ch * 60 + cm) return "closed";
  return "open";
}
function getPartnerFormatRate(partner, format) {
  return partner.formatRates.find((r) => r.format === format && r.enabled) ?? null;
}
function computePartnerQuote(partner, format, quantityMode, fulfillmentService) {
  const rate = getPartnerFormatRate(partner, format);
  if (!rate) return null;
  if (!partner.services[fulfillmentService]) return null;
  const qtyMultiplier = quantityMode === "pair" ? 1.85 : 1;
  const plateManufacturingDh = Math.round(rate.manufacturingPriceDh * qtyMultiplier);
  const serviceFeeDh = fulfillmentService === "delivery" ? partner.deliveryFeeDh : fulfillmentService === "installation" ? partner.installationFeeDh : 0;
  return {
    plateManufacturingDh,
    serviceFeeDh,
    totalDh: plateManufacturingDh + serviceFeeDh,
    etaMinutes: rate.estimatedEtaMinutes + (fulfillmentService === "delivery" ? 45 : 0)
  };
}
function buildPublicPartnerCard(partner, options = {}) {
  const distanceKm = options.customerLocation ? haversineDistanceKm(options.customerLocation, partner.location) : null;
  const quote = options.format && options.quantityMode && options.service ? computePartnerQuote(partner, options.format, options.quantityMode, options.service) : null;
  const fallbackRate = options.format ? getPartnerFormatRate(partner, options.format) : partner.formatRates.find((r) => r.enabled);
  const availability = getPartnerAvailability(partner, options.now);
  return {
    id: partner.id,
    dataOrigin: partner.dataOrigin,
    status: partner.status,
    tradeName: partner.tradeName,
    city: partner.city,
    address: partner.address,
    location: partner.location,
    coverageRadiusKm: partner.coverageRadiusKm,
    whatsapp: partner.whatsapp,
    hours: partner.hours,
    services: partner.services,
    formatRates: partner.formatRates,
    deliveryFeeDh: partner.deliveryFeeDh,
    installationFeeDh: partner.installationFeeDh,
    ratingAvg: partner.ratingAvg,
    ratingCount: partner.ratingCount,
    slaOnTimePct: partner.slaOnTimePct,
    distanceKm,
    estimatedEtaMinutes: quote?.etaMinutes ?? fallbackRate?.estimatedEtaMinutes ?? null,
    availability: options.ignoreHoursForPilotDisplay && partner.status === "ACTIVE_PARTNER" && !partner.dispatchPaused && partner.isOpenManual && partner.todayOrderCount < partner.dailyCapacity ? "open" : availability,
    matchingPriceDh: quote?.totalDh ?? fallbackRate?.manufacturingPriceDh ?? null,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${partner.location.lat},${partner.location.lng}`
  };
}
function rankEligiblePartnersForOrder(partners, input, pilotConfig) {
  const excluded = new Set(input.excludePartnerIds ?? []);
  const normCity = input.city.trim().toLowerCase();
  const pilotSet = new Set(pilotConfig.pilotCities.map((c) => c.trim().toLowerCase()));
  const candidates = [];
  for (const partner of partners) {
    if (excluded.has(partner.id)) continue;
    if (partner.status !== "ACTIVE_PARTNER") continue;
    if (partner.dispatchPaused || !partner.isOpenManual) continue;
    if (partner.todayOrderCount >= partner.dailyCapacity) continue;
    if (pilotConfig.restrictToPilotCities && !pilotSet.has(partner.city.trim().toLowerCase())) {
      continue;
    }
    const quote = computePartnerQuote(partner, input.format, input.quantityMode, input.fulfillmentService);
    if (!quote) continue;
    const distanceKm = haversineDistanceKm(input.customerLocation, partner.location);
    if (distanceKm > partner.coverageRadiusKm && partner.city.trim().toLowerCase() !== normCity) {
      continue;
    }
    const avail = input.ignoreHoursWindow ? "open" : getPartnerAvailability(partner, input.now);
    if (avail === "unavailable") continue;
    candidates.push({
      partner,
      distanceKm,
      etaMinutes: quote.etaMinutes,
      plateManufacturingDh: quote.plateManufacturingDh,
      serviceFeeDh: quote.serviceFeeDh,
      totalDh: quote.totalDh,
      avail
    });
  }
  if (candidates.length === 0) return [];
  const maxDist = Math.max(5, ...candidates.map((c) => c.distanceKm));
  const maxEta = Math.max(60, ...candidates.map((c) => c.etaMinutes));
  const minPrice = Math.min(...candidates.map((c) => c.totalDh));
  const maxPrice = Math.max(minPrice + 1, ...candidates.map((c) => c.totalDh));
  return candidates.map((c) => {
    const distanceScore = Math.round((1 - c.distanceKm / (maxDist + 1)) * 30);
    const availabilityScore = c.avail === "open" ? 20 : 8;
    const etaScore = Math.round((1 - c.etaMinutes / (maxEta + 30)) * 15);
    const qualityRaw = c.partner.ratingAvg / 5 * 0.6 + c.partner.slaOnTimePct / 100 * 0.4;
    const qualityScore = Math.round(qualityRaw * 20);
    const priceScore = Math.round((1 - (c.totalDh - minPrice) / (maxPrice - minPrice)) * 15);
    const rankScore = distanceScore + availabilityScore + etaScore + qualityScore + priceScore;
    return {
      partner: c.partner,
      distanceKm: c.distanceKm,
      estimatedEtaMinutes: c.etaMinutes,
      quotedTotalDh: c.totalDh,
      plateManufacturingDh: c.plateManufacturingDh,
      serviceFeeDh: c.serviceFeeDh,
      rankScore,
      breakdown: {
        distanceScore,
        availabilityScore,
        etaScore,
        qualityScore,
        priceScore
      }
    };
  }).sort((a, b) => b.rankScore - a.rankScore || a.distanceKm - b.distanceKm);
}
function deterministicSnapshotHash(input) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
function computeImmutableCommissionSnapshot(params) {
  const lockedAt = params.lockedAt ?? (/* @__PURE__ */ new Date()).toISOString();
  const safeRate = Math.max(0, Math.min(50, Number(params.commissionRatePct)));
  const commissionAmountDh = Number((params.orderTotalDh * safeRate / 100).toFixed(2));
  const partnerPayoutDh = Number((params.orderTotalDh - commissionAmountDh).toFixed(2));
  const hashInput = `${params.ledgerId}|${params.orderId}|${params.partnerId}|${params.orderTotalDh}|${safeRate}|${commissionAmountDh}|${partnerPayoutDh}|${lockedAt}`;
  return Object.freeze({
    ledgerId: params.ledgerId,
    orderId: params.orderId,
    partnerId: params.partnerId,
    orderTotalDh: Number(params.orderTotalDh.toFixed(2)),
    commissionRatePct: safeRate,
    commissionAmountDh,
    partnerPayoutDh,
    currency: "MAD",
    snapshotHash: deterministicSnapshotHash(hashInput),
    lockedAt
  });
}
function exportCommissionLedgerToCsv(entries) {
  const headers = [
    "Ledger ID",
    "Origine",
    "Commande",
    "Partenaire",
    "Total (DH)",
    "Commission (%)",
    "Frais BLAKTY (DH)",
    "Net Partenaire (DH)",
    "Statut",
    "Hash Snapshot",
    "Date Verrouillage"
  ];
  const lines = [headers.map(sanitizeCsvCell).join(";")];
  for (const e of entries) {
    lines.push(
      [
        e.ledgerId,
        e.dataOrigin,
        e.orderRef,
        e.partnerTradeName,
        e.orderTotalDh,
        e.commissionRatePct,
        e.commissionAmountDh,
        e.partnerPayoutDh,
        e.settlementStatus,
        e.snapshotHash,
        e.lockedAt
      ].map(sanitizeCsvCell).join(";")
    );
  }
  return lines.join("\n");
}
var MOCK_PILOT_PARTNERS = [
  {
    id: "prt-oujda-oriental",
    dataOrigin: "MOCK_PILOT_DATA",
    status: "ACTIVE_PARTNER",
    tradeName: "Atelier Gravure Al-Maghreb (PILOT)",
    legalName: "Al-Maghreb Signal\xE9tique SARL \u2014 MOCK",
    registrationRef: "MOCK-RC-OUJ-1042",
    city: "Oujda",
    address: "Boulevard Mohammed V, pr\xE8s Rond-Point Lazaret, Oujda",
    location: { lat: 34.6814, lng: -1.9086 },
    coverageRadiusKm: 20,
    phone: "+212600001001",
    whatsapp: "+212600001001",
    email: "atelier.oriental@mock.blakty.local",
    hours: { openTime: "08:30", closeTime: "19:30", closedDays: [0] },
    services: { pickup: true, delivery: true, installation: true },
    formatRates: [
      { format: "car-front", manufacturingPriceDh: 95, estimatedEtaMinutes: 45, enabled: true },
      { format: "car-rear", manufacturingPriceDh: 95, estimatedEtaMinutes: 45, enabled: true },
      { format: "moto", manufacturingPriceDh: 80, estimatedEtaMinutes: 40, enabled: true },
      { format: "special", manufacturingPriceDh: 115, estimatedEtaMinutes: 90, enabled: true }
    ],
    deliveryFeeDh: 20,
    installationFeeDh: 35,
    dailyCapacity: 18,
    todayOrderCount: 4,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 12,
    portfolioNotes: ["Aluminium embouti standard", "Pose rapide sur rendez-vous \xE0 Oujda"],
    ratingAvg: 4.8,
    ratingCount: 19,
    acceptanceRatePct: 96,
    slaOnTimePct: 95,
    verificationDocs: [
      {
        id: "pdoc-ouj-1",
        label: "Registre de commerce (sp\xE9cimen fictif)",
        originalName: "rc-mock-oujda.pdf",
        mimeType: "application/pdf",
        sizeBytes: 12400,
        storageKey: "specimen-demo-missing",
        uploadedAt: "2026-12-20T09:00:00.000Z",
        status: "verified",
        reviewedBy: "Admin Pilot",
        reviewedAt: "2026-12-20T12:00:00.000Z",
        rejectionReason: null
      }
    ],
    createdAt: "2026-12-20T09:00:00.000Z",
    verifiedAt: "2026-12-20T12:00:00.000Z",
    activatedAt: "2026-12-20T13:00:00.000Z",
    suspendedReason: null
  },
  {
    id: "prt-oujda-elqods",
    dataOrigin: "MOCK_PILOT_DATA",
    status: "ACTIVE_PARTNER",
    tradeName: "Signal\xE9tique El Qods (PILOT)",
    legalName: "El Qods Auto Services \u2014 MOCK",
    registrationRef: "MOCK-AE-OUJ-2201",
    city: "Oujda",
    address: "Quartier El Qods, Avenue Allal El Fassi, Oujda",
    location: { lat: 34.6712, lng: -1.8945 },
    coverageRadiusKm: 15,
    phone: "+212600001002",
    whatsapp: "+212600001002",
    email: "elqods@mock.blakty.local",
    hours: { openTime: "09:00", closeTime: "18:30", closedDays: [0] },
    services: { pickup: true, delivery: true, installation: false },
    formatRates: [
      { format: "car-front", manufacturingPriceDh: 89, estimatedEtaMinutes: 60, enabled: true },
      { format: "car-rear", manufacturingPriceDh: 89, estimatedEtaMinutes: 60, enabled: true },
      { format: "moto", manufacturingPriceDh: 79, estimatedEtaMinutes: 50, enabled: true },
      { format: "special", manufacturingPriceDh: 120, estimatedEtaMinutes: 120, enabled: false }
    ],
    deliveryFeeDh: 25,
    installationFeeDh: 0,
    dailyCapacity: 12,
    todayOrderCount: 3,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 12,
    portfolioNotes: ["Tarif comp\xE9titif paire voiture", "Retrait atelier sans attente"],
    ratingAvg: 4.5,
    ratingCount: 11,
    acceptanceRatePct: 91,
    slaOnTimePct: 90,
    verificationDocs: [],
    createdAt: "2026-12-21T09:00:00.000Z",
    verifiedAt: "2026-12-21T11:30:00.000Z",
    activatedAt: "2026-12-21T12:00:00.000Z",
    suspendedReason: null
  },
  {
    id: "prt-berkane-rif",
    dataOrigin: "MOCK_PILOT_DATA",
    status: "ACTIVE_PARTNER",
    tradeName: "Plaque Express Berkane (PILOT)",
    legalName: "Berkane Gravure Individuelle \u2014 MOCK",
    registrationRef: "MOCK-AE-BRK-3304",
    city: "Berkane",
    address: "Avenue Mohammed V, centre-ville, Berkane",
    location: { lat: 34.92, lng: -2.32 },
    coverageRadiusKm: 25,
    phone: "+212600001003",
    whatsapp: "+212600001003",
    email: "berkane@mock.blakty.local",
    hours: { openTime: "08:30", closeTime: "18:00", closedDays: [0] },
    services: { pickup: true, delivery: true, installation: true },
    formatRates: [
      { format: "car-front", manufacturingPriceDh: 99, estimatedEtaMinutes: 75, enabled: true },
      { format: "car-rear", manufacturingPriceDh: 99, estimatedEtaMinutes: 75, enabled: true },
      { format: "moto", manufacturingPriceDh: 85, estimatedEtaMinutes: 60, enabled: true },
      { format: "special", manufacturingPriceDh: 125, estimatedEtaMinutes: 120, enabled: true }
    ],
    deliveryFeeDh: 30,
    installationFeeDh: 40,
    dailyCapacity: 10,
    todayOrderCount: 2,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 14,
    portfolioNotes: ["Couverture Berkane / Sa\xEFdia / Ahfir"],
    ratingAvg: 4.6,
    ratingCount: 8,
    acceptanceRatePct: 88,
    slaOnTimePct: 92,
    verificationDocs: [],
    createdAt: "2026-12-22T09:00:00.000Z",
    verifiedAt: "2026-12-22T14:00:00.000Z",
    activatedAt: "2026-12-22T15:00:00.000Z",
    suspendedReason: null
  },
  {
    id: "prt-casa-maarif",
    dataOrigin: "MOCK_PILOT_DATA",
    status: "VERIFIED",
    tradeName: "Atelier Ma\xE2rif M\xE9tal (PILOT \u2014 non activ\xE9)",
    legalName: "Ma\xE2rif Metal Design \u2014 MOCK",
    registrationRef: "MOCK-RC-CAS-7720",
    city: "Casablanca",
    address: "Rue Abou El Alaa El Ma\xE2ri, Ma\xE2rif, Casablanca",
    location: { lat: 33.5883, lng: -7.6311 },
    coverageRadiusKm: 18,
    phone: "+212600001004",
    whatsapp: "+212600001004",
    email: "maarif@mock.blakty.local",
    hours: { openTime: "09:00", closeTime: "19:00", closedDays: [0] },
    services: { pickup: true, delivery: true, installation: true },
    formatRates: [
      { format: "car-front", manufacturingPriceDh: 109, estimatedEtaMinutes: 60, enabled: true },
      { format: "car-rear", manufacturingPriceDh: 109, estimatedEtaMinutes: 60, enabled: true },
      { format: "moto", manufacturingPriceDh: 95, estimatedEtaMinutes: 60, enabled: true },
      { format: "special", manufacturingPriceDh: 135, estimatedEtaMinutes: 150, enabled: true }
    ],
    deliveryFeeDh: 30,
    installationFeeDh: 45,
    dailyCapacity: 20,
    todayOrderCount: 0,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 12,
    portfolioNotes: ["En attente activation pilote Casablanca"],
    ratingAvg: 0,
    ratingCount: 0,
    acceptanceRatePct: 100,
    slaOnTimePct: 100,
    verificationDocs: [],
    createdAt: "2026-12-23T10:00:00.000Z",
    verifiedAt: "2026-12-24T10:00:00.000Z",
    activatedAt: null,
    suspendedReason: null
  },
  {
    id: "prt-oujda-pending",
    dataOrigin: "MOCK_PILOT_DATA",
    status: "REGISTERED",
    tradeName: "Gravure Hay Andalous (En attente v\xE9rif.)",
    legalName: "Hay Andalous Atelier \u2014 MOCK",
    registrationRef: "MOCK-AE-OUJ-9901",
    city: "Oujda",
    address: "Hay Andalous, Oujda",
    location: { lat: 34.6915, lng: -1.9255 },
    coverageRadiusKm: 10,
    phone: "+212600001005",
    whatsapp: "+212600001005",
    email: "andalous@mock.blakty.local",
    hours: { openTime: "09:00", closeTime: "18:00", closedDays: [0] },
    services: { pickup: true, delivery: false, installation: false },
    formatRates: [
      { format: "car-front", manufacturingPriceDh: 90, estimatedEtaMinutes: 90, enabled: true },
      { format: "car-rear", manufacturingPriceDh: 90, estimatedEtaMinutes: 90, enabled: true },
      { format: "moto", manufacturingPriceDh: 80, estimatedEtaMinutes: 90, enabled: true },
      { format: "special", manufacturingPriceDh: 110, estimatedEtaMinutes: 180, enabled: false }
    ],
    deliveryFeeDh: 0,
    installationFeeDh: 0,
    dailyCapacity: 8,
    todayOrderCount: 0,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 12,
    portfolioNotes: ["Inscription pilote soumise \u2014 documents \xE0 v\xE9rifier"],
    ratingAvg: 0,
    ratingCount: 0,
    acceptanceRatePct: 100,
    slaOnTimePct: 100,
    verificationDocs: [],
    createdAt: "2026-12-27T11:00:00.000Z",
    verifiedAt: null,
    activatedAt: null,
    suspendedReason: null
  }
];
var PILOT_CITY_CENTERS = {
  Oujda: { label: "Oujda (Pilote)", center: { lat: 34.6765, lng: -1.9015 }, zoomKm: 5.5 },
  Berkane: { label: "Berkane / Oriental", center: { lat: 34.92, lng: -2.32 }, zoomKm: 14 },
  Casablanca: { label: "Casablanca", center: { lat: 33.5883, lng: -7.6311 }, zoomKm: 12 },
  All: { label: "Toutes villes", center: { lat: 34.35, lng: -4.2 }, zoomKm: 360 }
};

// server/partnerNetworkRoutes.ts
function hashPassword(password, salt) {
  const realSalt = salt ?? crypto3.randomBytes(16).toString("hex");
  const hash = crypto3.scryptSync(password, realSalt, 64).toString("hex");
  return { salt: realSalt, hash };
}
function safeEqual(a, b) {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) return false;
  return crypto3.timingSafeEqual(ba, bb);
}
function safePhoneDigits(raw) {
  return raw.replace(/[^\d]/g, "");
}
function makeOrderWaLink(phone, text) {
  let digits = safePhoneDigits(phone);
  if (digits.startsWith("00212")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `212${digits.slice(1)}`;
  return {
    url: `https://wa.me/${digits}?text=${encodeURIComponent(text)}`,
    autoSent: false
  };
}
function createInitialNetworkStore() {
  const now = "2026-12-27T12:00:00.000Z";
  const partners = structuredClone(MOCK_PILOT_PARTNERS);
  const sampleOrder = {
    id: "NET-2026-501",
    idempotencyKey: "mock-seed-501",
    dataOrigin: "MOCK_PILOT_DATA",
    routingMode: "smart_match",
    status: "COMPLETED",
    customerUserId: "usr-mock-cust-1",
    customerName: "Client Pilote Oujda (MOCK)",
    customerPhone: "+212600009001",
    city: "Oujda",
    address: "Avenue Mohammed V, Oujda (donn\xE9e fictive)",
    customerLocation: { lat: 34.684, lng: -1.912 },
    plate: {
      format: "car-front",
      number: "48120",
      arabicLetter: "\u0623",
      prefectureCode: 48,
      quantityMode: "pair"
    },
    fulfillmentService: "installation",
    kycRequired: false,
    kycDocument: null,
    assignedPartnerId: "prt-oujda-oriental",
    assignedPartnerTradeName: "Atelier Gravure Al-Maghreb (PILOT)",
    rankedCandidateIds: ["prt-oujda-oriental", "prt-oujda-elqods"],
    handoffPin: null,
    ...(() => {
      const { salt, hash } = hashSecretScrypt("4812");
      return { handoffPinHash: hash, handoffPinSalt: salt };
    })(),
    pricingSnapshot: {
      plateManufacturingDh: 176,
      serviceFeeDh: 35,
      orderTotalDh: 211,
      currency: "MAD",
      pricingVersion: 1,
      snapshotHash: deterministicSnapshotHash("NET-2026-501|211|prt-oujda-oriental"),
      lockedAt: now
    },
    commissionSnapshot: computeImmutableCommissionSnapshot({
      ledgerId: "LDG-MOCK-501",
      orderId: "NET-2026-501",
      partnerId: "prt-oujda-oriental",
      orderTotalDh: 211,
      commissionRatePct: 12,
      lockedAt: now
    }),
    transitionHistory: [
      { from: null, to: "REQUESTED", at: now, actor: "Client Pilote (MOCK)", role: "customer" },
      { from: "REQUESTED", to: "OFFERED", at: now, actor: "Smart Match", role: "system" },
      { from: "OFFERED", to: "ACCEPTED", at: now, actor: "Atelier Al-Maghreb (MOCK)", role: "partner" },
      { from: "ACCEPTED", to: "IN_PRODUCTION", at: now, actor: "Atelier Al-Maghreb (MOCK)", role: "partner" },
      { from: "IN_PRODUCTION", to: "READY", at: now, actor: "Atelier Al-Maghreb (MOCK)", role: "partner" },
      { from: "READY", to: "COMPLETED", at: now, actor: "Atelier Al-Maghreb (MOCK)", role: "partner", note: "Remise confirm\xE9e (MOCK)" }
    ],
    dispute: null,
    reviewId: null,
    createdAt: now,
    updatedAt: now,
    completedAt: now
  };
  const sampleLedger = {
    ...sampleOrder.commissionSnapshot,
    dataOrigin: "MOCK_PILOT_DATA",
    orderRef: sampleOrder.id,
    partnerTradeName: sampleOrder.assignedPartnerTradeName,
    settlementStatus: "accrued",
    settledAt: null,
    settledBy: null,
    disputeNote: null,
    createdAt: now
  };
  const sampleOffer = {
    id: "OFR-MOCK-501",
    orderId: sampleOrder.id,
    partnerId: "prt-oujda-oriental",
    partnerTradeName: sampleOrder.assignedPartnerTradeName,
    attemptOrder: 1,
    rankScore: 91,
    distanceKm: 0.42,
    quotedTotalDh: 211,
    estimatedEtaMinutes: 45,
    status: "ACCEPTED",
    offeredAt: now,
    expiresAt: "2026-12-27T12:05:00.000Z",
    respondedAt: now,
    declineReason: null
  };
  return {
    config: structuredClone(DEFAULT_PILOT_CONFIG),
    partners,
    orders: [sampleOrder],
    offers: [sampleOffer],
    ledger: [sampleLedger],
    reviews: [],
    credentials: []
  };
}
function validLatLng(loc) {
  if (!loc || typeof loc !== "object") return null;
  const lat = Number(loc.lat);
  const lng = Number(loc.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < 20 || lat > 37 || lng < -18 || lng > 0) return null;
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}
function saveBase64DocToVault(params) {
  const mime = params.mimeType.trim().toLowerCase();
  if (!ALLOWED_KYC_MIME_TYPES.includes(mime)) {
    return { ok: false, error: "Format non autoris\xE9. Utilisez JPG, PNG ou PDF uniquement." };
  }
  const cleanB64 = params.base64.includes(",") ? params.base64.split(",")[1] : params.base64;
  const buf = Buffer.from(cleanB64, "base64");
  if (buf.length === 0) return { ok: false, error: "Fichier vide." };
  if (buf.length > MAX_KYC_BYTES) {
    return { ok: false, error: "Fichier trop volumineux (max 10 Mo)." };
  }
  if (!verifyMagicBytes(new Uint8Array(buf.subarray(0, 16)), mime)) {
    return { ok: false, error: "Signature binaire (magic bytes) invalide pour ce type MIME." };
  }
  const ext = mime === "application/pdf" ? ".pdf" : mime === "image/png" ? ".png" : ".jpg";
  const storageKey = `${params.prefix}-${crypto3.randomUUID()}${ext}`;
  if (params.allowDisk) {
    const dest = params.resolveVaultPath(storageKey);
    if (!dest) return { ok: false, error: "Chemin coffre-fort invalide." };
    fs2.writeFileSync(dest, buf);
  }
  return {
    ok: true,
    storageKey,
    sizeBytes: buf.length,
    originalName: path2.basename(params.originalName || `doc${ext}`).slice(0, 120)
  };
}
function mountPartnerNetworkRoutes(deps) {
  const {
    app,
    dataDir,
    allowDisk,
    allowPilotDemoAuth,
    signToken,
    verifyToken,
    resolveVaultPath,
    recordAudit,
    isAdminTokenActive
  } = deps;
  const stripOrderSecrets = (order) => {
    const { handoffPinHash: _h, handoffPinSalt: _s, ...safe } = order;
    return safe;
  };
  const storePath = path2.resolve(dataDir, "network-store.json");
  let netStore = createInitialNetworkStore();
  if (allowDisk && fs2.existsSync(storePath)) {
    try {
      const parsed = JSON.parse(fs2.readFileSync(storePath, "utf8"));
      if (parsed && Array.isArray(parsed.partners) && Array.isArray(parsed.orders)) {
        netStore = {
          ...netStore,
          ...parsed,
          offers: Array.isArray(parsed.offers) ? parsed.offers : [],
          ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
          reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
          credentials: Array.isArray(parsed.credentials) ? parsed.credentials : []
        };
      }
    } catch {
    }
  }
  function persist() {
    if (!allowDisk) return;
    fs2.writeFileSync(storePath, JSON.stringify(netStore, null, 2), "utf8");
  }
  const pinLimiter = new PinAttemptLimiter(5, 15 * 60 * 1e3);
  function requireNetworkAuth(roles) {
    return async (req, res, next) => {
      const header = req.headers.authorization ?? "";
      const match = header.match(/^Bearer\s+(.+)$/i);
      if (!match) {
        res.status(401).json({ error: "Authentification requise." });
        return;
      }
      const raw = await verifyToken(match[1]);
      if (!raw) {
        res.status(401).json({ error: "Session invalide ou expir\xE9e." });
        return;
      }
      if (raw.typ !== "network" && raw.role === "admin" && isAdminTokenActive(raw)) {
        const mapped = {
          sub: raw.sub,
          email: raw.email,
          displayName: raw.displayName,
          role: "admin",
          partnerId: null,
          typ: "admin",
          exp: raw.exp
        };
        if (roles && !roles.includes(mapped.role)) {
          res.status(403).json({ error: "Permission insuffisante." });
          return;
        }
        req.netSession = mapped;
        next();
        return;
      }
      if (raw.typ !== "network") {
        res.status(403).json({ error: "R\xF4le insuffisant pour le r\xE9seau partenaire." });
        return;
      }
      if (roles && !roles.includes(raw.role)) {
        res.status(403).json({ error: `Permission insuffisante (r\xF4le : ${raw.role}).` });
        return;
      }
      if (raw.role === "partner") {
        const partner = netStore.partners.find((p) => p.id === raw.partnerId);
        if (!partner) {
          res.status(403).json({ error: "Compte partenaire introuvable." });
          return;
        }
      }
      req.netSession = raw;
      next();
    };
  }
  function createOfferForOrder(order, candidateIds, attemptOrder, nowMs = Date.now()) {
    const maxIdx = Math.min(candidateIds.length, netStore.config.maxCascadeAttempts);
    let chosenPartner = null;
    let chosenAttempt = attemptOrder;
    let chosenQuote = null;
    for (let idx = attemptOrder - 1; idx < maxIdx; idx++) {
      const pid = candidateIds[idx];
      if (!pid) continue;
      const partner2 = netStore.partners.find((p) => p.id === pid);
      if (!partner2 || partner2.status !== "ACTIVE_PARTNER" || partner2.dispatchPaused || !partner2.isOpenManual || partner2.todayOrderCount >= partner2.dailyCapacity) {
        continue;
      }
      const quote2 = computePartnerQuote(
        partner2,
        order.plate.format,
        order.plate.quantityMode,
        order.fulfillmentService
      );
      if (!quote2) continue;
      chosenPartner = partner2;
      chosenAttempt = idx + 1;
      chosenQuote = quote2;
      break;
    }
    if (!chosenPartner || !chosenQuote) return null;
    const partner = chosenPartner;
    const quote = chosenQuote;
    attemptOrder = chosenAttempt;
    const dist = order.customerLocation ? haversineDistanceKm(order.customerLocation, partner.location) : 0;
    const ttlMs = Math.max(30, netStore.config.defaultOfferTtlSeconds) * 1e3;
    const offeredAt = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + ttlMs).toISOString();
    const offer = {
      id: `OFR-${crypto3.randomBytes(3).toString("hex").toUpperCase()}`,
      orderId: order.id,
      partnerId: partner.id,
      partnerTradeName: partner.tradeName,
      attemptOrder,
      rankScore: Math.max(50, 96 - (attemptOrder - 1) * 7),
      distanceKm: dist,
      quotedTotalDh: quote.totalDh,
      estimatedEtaMinutes: quote.etaMinutes,
      status: "OFFERED",
      offeredAt,
      expiresAt,
      respondedAt: null,
      declineReason: null
    };
    netStore.offers.unshift(offer);
    order.status = "OFFERED";
    order.assignedPartnerId = null;
    order.assignedPartnerTradeName = null;
    order.updatedAt = offeredAt;
    order.transitionHistory.push({
      from: "REQUESTED",
      to: "OFFERED",
      at: offeredAt,
      actor: "Dispatch BLAKTY",
      role: "system",
      note: `Offre #${attemptOrder} propos\xE9e \xE0 ${partner.tradeName} (expiration ${netStore.config.defaultOfferTtlSeconds}s).`
    });
    return offer;
  }
  function sweepExpiredOffers(nowMs = Date.now()) {
    let changed = false;
    const openOffers = netStore.offers.filter(
      (o) => o.status === "OFFERED" && new Date(o.expiresAt).getTime() <= nowMs
    );
    for (const offer of openOffers) {
      offer.status = "EXPIRED";
      offer.respondedAt = new Date(nowMs).toISOString();
      changed = true;
      const order = netStore.orders.find((ord) => ord.id === offer.orderId);
      if (!order || order.status !== "OFFERED") continue;
      order.transitionHistory.push({
        from: "OFFERED",
        to: "EXPIRED",
        at: new Date(nowMs).toISOString(),
        actor: "Horloge Dispatch",
        role: "system",
        note: `Offre #${offer.attemptOrder} (${offer.partnerTradeName}) expir\xE9e automatiquement.`
      });
      const nextAttempt = offer.attemptOrder + 1;
      const nextOffer = createOfferForOrder(order, order.rankedCandidateIds, nextAttempt, nowMs);
      if (!nextOffer) {
        order.status = "EXPIRED";
        order.updatedAt = new Date(nowMs).toISOString();
        order.transitionHistory.push({
          from: "EXPIRED",
          to: "EXPIRED",
          at: new Date(nowMs).toISOString(),
          actor: "Horloge Dispatch",
          role: "system",
          note: "Aucun autre partenaire \xE9ligible disponible pour la cascade."
        });
      }
    }
    if (changed) persist();
    return changed;
  }
  function lockLedgerOnce(order, actor) {
    if (!order.assignedPartnerId) return null;
    const existing = netStore.ledger.find((l) => l.orderId === order.id);
    if (existing) {
      order.commissionSnapshot = existing;
      return existing;
    }
    const partner = netStore.partners.find((p) => p.id === order.assignedPartnerId);
    const rate = partner?.commissionRatePct ?? netStore.config.defaultCommissionRatePct;
    const lockedAt = (/* @__PURE__ */ new Date()).toISOString();
    const ledgerId = `LDG-${crypto3.randomBytes(3).toString("hex").toUpperCase()}`;
    const snap = computeImmutableCommissionSnapshot({
      ledgerId,
      orderId: order.id,
      partnerId: order.assignedPartnerId,
      orderTotalDh: order.pricingSnapshot.orderTotalDh,
      commissionRatePct: rate,
      lockedAt
    });
    const entry = {
      ...snap,
      dataOrigin: order.dataOrigin,
      orderRef: order.id,
      partnerTradeName: order.assignedPartnerTradeName ?? partner?.tradeName ?? "Atelier",
      settlementStatus: "accrued",
      settledAt: null,
      settledBy: null,
      disputeNote: null,
      createdAt: lockedAt
    };
    netStore.ledger.unshift(entry);
    order.commissionSnapshot = snap;
    recordAudit({
      actor,
      role: "system",
      category: "pricing",
      action: "Snapshot commission verrouill\xE9",
      target: order.id,
      details: `Commission ${snap.commissionRatePct}% (${snap.commissionAmountDh} DH), net partenaire ${snap.partnerPayoutDh} DH (hash ${snap.snapshotHash}).`,
      severity: "info"
    });
    return entry;
  }
  app.get("/api/network/config", (_req, res) => {
    res.json({ config: netStore.config });
  });
  app.get("/api/network/partners", (req, res) => {
    const city = String(req.query.city ?? "").trim().toLowerCase();
    const q = String(req.query.q ?? "").trim().toLowerCase();
    const format = String(req.query.format ?? "").trim();
    const quantityMode = String(req.query.quantityMode ?? "pair");
    const rawService = String(req.query.service ?? "").trim();
    const service = rawService === "delivery" || rawService === "installation" ? rawService : "pickup";
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const customerLocation = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
    const list = netStore.partners.filter((p) => p.status === "ACTIVE_PARTNER").filter((p) => {
      if (city && city !== "all" && p.city.trim().toLowerCase() !== city) return false;
      if (q) {
        const hay = `${p.tradeName} ${p.city} ${p.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (format && !p.formatRates.some((r) => r.format === format && r.enabled)) return false;
      if (rawService && !p.services[service]) return false;
      return true;
    }).map(
      (p) => buildPublicPartnerCard(p, {
        customerLocation,
        format: format || void 0,
        quantityMode,
        service,
        ignoreHoursForPilotDisplay: true
      })
    ).sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    res.json({ partners: list, pilotConfig: netStore.config });
  });
  app.post("/api/network/partners/register", async (req, res) => {
    const body = req.body ?? {};
    const tradeName = String(body.tradeName ?? "").trim();
    const legalName = String(body.legalName ?? "").trim();
    const registrationRef = String(body.registrationRef ?? "").trim();
    const city = String(body.city ?? "").trim();
    const address = String(body.address ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const whatsapp = String(body.whatsapp ?? phone).trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const location = validLatLng(body.location);
    if (!tradeName || !legalName || !city || !address || !phone || !email) {
      res.status(400).json({ error: "Identit\xE9 atelier, ville, adresse, t\xE9l\xE9phone et e-mail requis." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Mot de passe requis (minimum 8 caract\xE8res)." });
      return;
    }
    if (!location) {
      res.status(400).json({ error: "Coordonn\xE9es GPS valides au Maroc requises." });
      return;
    }
    if (netStore.partners.some((p) => p.email.toLowerCase() === email)) {
      res.status(409).json({ error: "Un atelier avec cet e-mail existe d\xE9j\xE0." });
      return;
    }
    const docs = [];
    if (body.verificationDoc?.base64 && body.verificationDoc?.mimeType) {
      const saved = saveBase64DocToVault({
        base64: String(body.verificationDoc.base64),
        originalName: String(body.verificationDoc.fileName ?? "justificatif-atelier"),
        mimeType: String(body.verificationDoc.mimeType),
        prefix: "pdoc",
        allowDisk,
        resolveVaultPath
      });
      if (!saved.ok) {
        res.status(400).json({ error: saved.error });
        return;
      }
      docs.push({
        id: `PDOC-${crypto3.randomBytes(3).toString("hex").toUpperCase()}`,
        label: String(body.verificationDoc.label ?? "Pi\xE8ce d\u2019identification entreprise").slice(0, 120),
        originalName: saved.originalName,
        mimeType: String(body.verificationDoc.mimeType).toLowerCase(),
        sizeBytes: saved.sizeBytes,
        storageKey: saved.storageKey,
        uploadedAt: (/* @__PURE__ */ new Date()).toISOString(),
        status: "uploaded",
        reviewedBy: null,
        reviewedAt: null,
        rejectionReason: null
      });
    }
    const partnerId = `prt-${crypto3.randomBytes(4).toString("hex")}`;
    const formatRates = Array.isArray(body.formatRates) && body.formatRates.length > 0 ? body.formatRates.map((r) => ({
      format: r.format,
      manufacturingPriceDh: Math.max(40, Number(r.manufacturingPriceDh) || 95),
      estimatedEtaMinutes: Math.max(15, Number(r.estimatedEtaMinutes) || 60),
      enabled: Boolean(r.enabled)
    })) : [
      { format: "car-front", manufacturingPriceDh: 95, estimatedEtaMinutes: 60, enabled: true },
      { format: "car-rear", manufacturingPriceDh: 95, estimatedEtaMinutes: 60, enabled: true },
      { format: "moto", manufacturingPriceDh: 85, estimatedEtaMinutes: 60, enabled: true },
      { format: "special", manufacturingPriceDh: 120, estimatedEtaMinutes: 120, enabled: false }
    ];
    const partner = {
      id: partnerId,
      dataOrigin: "LIVE",
      status: "REGISTERED",
      // Strict gate: never auto-activated!
      tradeName: tradeName.slice(0, 120),
      legalName: legalName.slice(0, 120),
      registrationRef: registrationRef.slice(0, 80) || "\xC0 v\xE9rifier",
      googlePlaceId: typeof body.googlePlaceId === "string" && body.googlePlaceId.trim() ? body.googlePlaceId.trim().slice(0, 200) : null,
      city: city.slice(0, 60),
      address: address.slice(0, 200),
      location,
      coverageRadiusKm: Math.max(3, Math.min(100, Number(body.coverageRadiusKm) || 15)),
      phone: phone.slice(0, 30),
      whatsapp: whatsapp.slice(0, 30),
      email,
      hours: {
        openTime: String(body.hours?.openTime ?? "09:00"),
        closeTime: String(body.hours?.closeTime ?? "18:30"),
        closedDays: Array.isArray(body.hours?.closedDays) ? body.hours.closedDays : [0]
      },
      services: {
        pickup: body.services?.pickup !== false,
        delivery: Boolean(body.services?.delivery),
        installation: Boolean(body.services?.installation)
      },
      formatRates,
      deliveryFeeDh: Math.max(0, Number(body.deliveryFeeDh) || 0),
      installationFeeDh: Math.max(0, Number(body.installationFeeDh) || 0),
      dailyCapacity: Math.max(1, Math.min(200, Number(body.dailyCapacity) || 10)),
      todayOrderCount: 0,
      isOpenManual: true,
      dispatchPaused: true,
      // Paused until verified & activated by Admin
      commissionRatePct: netStore.config.defaultCommissionRatePct,
      portfolioNotes: Array.isArray(body.portfolioNotes) ? body.portfolioNotes.map((n) => String(n).slice(0, 140)).slice(0, 6) : [],
      ratingAvg: 0,
      ratingCount: 0,
      acceptanceRatePct: 100,
      slaOnTimePct: 100,
      verificationDocs: docs,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      verifiedAt: null,
      activatedAt: null,
      suspendedReason: null
    };
    const { salt, hash } = hashPassword(password);
    const cred = {
      userId: `usr-${partnerId}`,
      email,
      displayName: partner.tradeName,
      role: "partner",
      partnerId,
      salt,
      passwordHash: hash
    };
    netStore.partners.unshift(partner);
    netStore.credentials.push(cred);
    persist();
    recordAudit({
      actor: partner.tradeName,
      role: "system",
      category: "rbac",
      action: "Inscription partenaire pilote (REGISTERED)",
      target: partner.id,
      details: `${partner.city} \xB7 ${docs.length} justificatif(s) priv\xE9(s) d\xE9pos\xE9(s) \xB7 invisible sur la carte jusqu\u2019\xE0 validation Admin.`,
      severity: "info"
    });
    const token = await signToken({
      sub: cred.userId,
      email: cred.email,
      displayName: cred.displayName,
      role: "partner",
      partnerId: partner.id,
      typ: "network",
      exp: Date.now() + 8 * 60 * 60 * 1e3
    });
    res.status(201).json({
      token,
      user: { id: cred.userId, email: cred.email, displayName: cred.displayName, role: "partner", partnerId: partner.id },
      partner
    });
  });
  app.post("/api/network/auth/register-customer", async (req, res) => {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");
    const displayName = String(req.body?.displayName ?? "").trim();
    if (!email || !displayName || password.length < 8) {
      res.status(400).json({ error: "Nom, e-mail et mot de passe (min 8 car.) requis." });
      return;
    }
    if (netStore.credentials.some((c) => c.email === email)) {
      res.status(409).json({ error: "Cet e-mail est d\xE9j\xE0 enregistr\xE9." });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const cred = {
      userId: `usr-cust-${crypto3.randomBytes(4).toString("hex")}`,
      email,
      displayName: displayName.slice(0, 100),
      role: "customer",
      partnerId: null,
      salt,
      passwordHash: hash
    };
    netStore.credentials.push(cred);
    persist();
    const token = await signToken({
      sub: cred.userId,
      email: cred.email,
      displayName: cred.displayName,
      role: "customer",
      partnerId: null,
      typ: "network",
      exp: Date.now() + 8 * 60 * 60 * 1e3
    });
    res.status(201).json({
      token,
      user: { id: cred.userId, email: cred.email, displayName: cred.displayName, role: "customer", partnerId: null }
    });
  });
  app.post("/api/network/auth/login", async (req, res) => {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");
    const cred = netStore.credentials.find((c) => c.email === email);
    if (!cred) {
      res.status(401).json({ error: "Identifiants invalides." });
      return;
    }
    const { hash } = hashPassword(password, cred.salt);
    if (!safeEqual(hash, cred.passwordHash)) {
      res.status(401).json({ error: "Identifiants invalides." });
      return;
    }
    const token = await signToken({
      sub: cred.userId,
      email: cred.email,
      displayName: cred.displayName,
      role: cred.role,
      partnerId: cred.partnerId,
      typ: "network",
      exp: Date.now() + 8 * 60 * 60 * 1e3
    });
    res.json({
      token,
      user: {
        id: cred.userId,
        email: cred.email,
        displayName: cred.displayName,
        role: cred.role,
        partnerId: cred.partnerId
      }
    });
  });
  app.post("/api/network/auth/pilot-partner-session", async (req, res) => {
    if (!allowPilotDemoAuth) {
      res.status(403).json({ error: "Mode pilote d\xE9sactiv\xE9 en production." });
      return;
    }
    const partnerId = String(req.body?.partnerId ?? "");
    const partner = netStore.partners.find((p) => p.id === partnerId && p.dataOrigin === "MOCK_PILOT_DATA");
    if (!partner) {
      res.status(404).json({ error: "Atelier MOCK_PILOT_DATA introuvable." });
      return;
    }
    const userId = `pilot-${partner.id}`;
    const token = await signToken({
      sub: userId,
      email: partner.email,
      displayName: partner.tradeName,
      role: "partner",
      partnerId: partner.id,
      typ: "network",
      exp: Date.now() + 4 * 60 * 60 * 1e3
    });
    res.json({
      token,
      demoMode: true,
      user: {
        id: userId,
        email: partner.email,
        displayName: partner.tradeName,
        role: "partner",
        partnerId: partner.id
      },
      partner
    });
  });
  app.post("/api/network/orders", async (req, res) => {
    sweepExpiredOffers();
    const body = req.body ?? {};
    const idempotencyKey = String(req.headers["idempotency-key"] ?? body.idempotencyKey ?? "").trim() || `idem-${crypto3.randomUUID()}`;
    const existing = netStore.orders.find((o) => o.idempotencyKey === idempotencyKey);
    if (existing) {
      res.status(200).json({ order: existing, deduplicated: true });
      return;
    }
    let customerUserId = `guest-${crypto3.randomBytes(3).toString("hex")}`;
    const authHeader = req.headers.authorization ?? "";
    const m = authHeader.match(/^Bearer\s+(.+)$/i);
    if (m) {
      const payload = await verifyToken(m[1]);
      if (payload?.sub) customerUserId = payload.sub;
    }
    const routingMode = String(body.routingMode ?? "smart_match");
    if (!["nearest_partner", "smart_match", "direct_blakty"].includes(routingMode)) {
      res.status(400).json({ error: "Mode de routage invalide." });
      return;
    }
    const customerName = String(body.customerName ?? "").trim();
    const customerPhone = String(body.customerPhone ?? "").trim();
    const city = String(body.city ?? "").trim();
    const address = String(body.address ?? "").trim();
    if (!customerName || !customerPhone || !city) {
      res.status(400).json({ error: "Nom, t\xE9l\xE9phone et ville requis." });
      return;
    }
    const plateFormat = String(body.plate?.format ?? "car-front");
    const quantityMode = String(body.plate?.quantityMode ?? "pair");
    const fulfillmentService = String(body.fulfillmentService ?? "pickup");
    const customerLocation = validLatLng(body.customerLocation) ?? { lat: 34.6814, lng: -1.9086 };
    const preferredPartnerId = body.selectedPartnerId ? String(body.selectedPartnerId) : null;
    let ranked = rankEligiblePartnersForOrder(
      netStore.partners,
      {
        customerLocation,
        city,
        format: plateFormat,
        quantityMode,
        fulfillmentService,
        ignoreHoursWindow: true
      },
      netStore.config
    );
    if (routingMode === "nearest_partner" && preferredPartnerId) {
      const chosen = ranked.find((r) => r.partner.id === preferredPartnerId);
      if (!chosen) {
        const raw = netStore.partners.find((p) => p.id === preferredPartnerId);
        if (!raw || raw.status !== "ACTIVE_PARTNER" || raw.dispatchPaused || !raw.isOpenManual || raw.todayOrderCount >= raw.dailyCapacity) {
          res.status(400).json({ error: "Le partenaire s\xE9lectionn\xE9 n\u2019est pas disponible pour recevoir une commande." });
          return;
        }
        const pilotSet = new Set(netStore.config.pilotCities.map((c) => c.trim().toLowerCase()));
        if (netStore.config.restrictToPilotCities && !pilotSet.has(raw.city.trim().toLowerCase())) {
          res.status(400).json({ error: "Cet atelier se trouve hors de la zone pilote active." });
          return;
        }
        const quote = computePartnerQuote(raw, plateFormat, quantityMode, fulfillmentService);
        if (!quote) {
          res.status(400).json({ error: "Ce partenaire ne supporte pas le format ou service choisi." });
          return;
        }
        ranked = [
          {
            partner: raw,
            distanceKm: haversineDistanceKm(customerLocation, raw.location),
            estimatedEtaMinutes: quote.etaMinutes,
            quotedTotalDh: quote.totalDh,
            plateManufacturingDh: quote.plateManufacturingDh,
            serviceFeeDh: quote.serviceFeeDh,
            rankScore: 100,
            breakdown: { distanceScore: 30, availabilityScore: 20, etaScore: 15, qualityScore: 20, priceScore: 15 }
          },
          ...ranked
        ];
      } else {
        ranked = [chosen, ...ranked.filter((r) => r.partner.id !== preferredPartnerId)];
      }
    }
    let kycDoc = null;
    if (body.kycDocument?.base64 && body.kycDocument?.mimeType) {
      const saved = saveBase64DocToVault({
        base64: String(body.kycDocument.base64),
        originalName: String(body.kycDocument.fileName ?? "carte-grise"),
        mimeType: String(body.kycDocument.mimeType),
        prefix: "netkyc",
        allowDisk,
        resolveVaultPath
      });
      if (!saved.ok) {
        res.status(400).json({ error: saved.error });
        return;
      }
      kycDoc = {
        id: `KYC-${crypto3.randomBytes(3).toString("hex").toUpperCase()}`,
        originalName: saved.originalName,
        mimeType: String(body.kycDocument.mimeType).toLowerCase(),
        sizeBytes: saved.sizeBytes,
        storageKey: saved.storageKey,
        status: "uploaded"
      };
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    let orderId = `NET-${(/* @__PURE__ */ new Date()).getFullYear()}-${crypto3.randomInt(1e3, 9999)}`;
    while (netStore.orders.some((o) => o.id === orderId)) {
      orderId = `NET-${(/* @__PURE__ */ new Date()).getFullYear()}-${crypto3.randomInt(1e3, 9999)}`;
    }
    const top = ranked[0];
    const plateManufacturingDh = top?.plateManufacturingDh ?? (quantityMode === "pair" ? 189 : quantityMode === "moto" ? 89 : 99);
    const serviceFeeDh = top?.serviceFeeDh ?? (fulfillmentService === "delivery" ? 35 : fulfillmentService === "installation" ? 40 : 0);
    const orderTotalDh = plateManufacturingDh + serviceFeeDh;
    const order = {
      id: orderId,
      idempotencyKey,
      dataOrigin: top?.partner.dataOrigin === "MOCK_PILOT_DATA" ? "MOCK_PILOT_DATA" : "LIVE",
      routingMode,
      status: "REQUESTED",
      customerUserId,
      customerName: customerName.slice(0, 120),
      customerPhone: customerPhone.slice(0, 30),
      city: city.slice(0, 60),
      address: address.slice(0, 200),
      customerLocation,
      plate: {
        format: plateFormat,
        number: String(body.plate?.number ?? "48120").slice(0, 8),
        arabicLetter: String(body.plate?.arabicLetter ?? "\u0623").slice(0, 4),
        prefectureCode: Number(body.plate?.prefectureCode ?? 48),
        quantityMode
      },
      fulfillmentService,
      kycRequired: Boolean(body.kycRequired),
      kycDocument: kycDoc,
      assignedPartnerId: null,
      assignedPartnerTradeName: null,
      rankedCandidateIds: ranked.map((r) => r.partner.id),
      ...(() => {
        const plainPin = String(1e3 + crypto3.randomInt(0, 9e3));
        const { salt, hash } = hashSecretScrypt(plainPin);
        req.__issuedHandoffPin = plainPin;
        return { handoffPin: null, handoffPinHash: hash, handoffPinSalt: salt };
      })(),
      pricingSnapshot: {
        plateManufacturingDh,
        serviceFeeDh,
        orderTotalDh,
        currency: "MAD",
        pricingVersion: 1,
        snapshotHash: deterministicSnapshotHash(`${orderId}|${plateManufacturingDh}|${serviceFeeDh}|${orderTotalDh}|${nowIso}`),
        lockedAt: nowIso
      },
      commissionSnapshot: null,
      transitionHistory: [
        {
          from: null,
          to: "REQUESTED",
          at: nowIso,
          actor: customerName,
          role: "customer",
          note: `Mode : ${routingMode}`
        }
      ],
      dispute: null,
      reviewId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: null
    };
    netStore.orders.unshift(order);
    let initialOffer = null;
    if (routingMode !== "direct_blakty" && order.rankedCandidateIds.length > 0) {
      initialOffer = createOfferForOrder(order, order.rankedCandidateIds, 1);
    }
    persist();
    recordAudit({
      actor: customerName,
      role: "system",
      category: "orders",
      action: `Commande r\xE9seau cr\xE9\xE9e (${routingMode})`,
      target: order.id,
      details: `${order.city} \xB7 ${order.pricingSnapshot.orderTotalDh} DH fig\xE9 \xB7 ${ranked.length} candidat(s) \xE9ligible(s).`,
      severity: "info"
    });
    const isGuestOrder = customerUserId.startsWith("guest-");
    const customerToken = isGuestOrder ? await signToken({
      sub: customerUserId,
      email: "",
      displayName: order.customerName,
      role: "customer",
      partnerId: null,
      typ: "network",
      exp: Date.now() + 24 * 60 * 60 * 1e3
    }) : void 0;
    const issuedPin = req.__issuedHandoffPin ?? null;
    const { handoffPinHash: _h, handoffPinSalt: _s, ...safeOrder } = order;
    res.status(201).json({
      order: { ...safeOrder, handoffPin: issuedPin },
      initialOffer,
      customerToken,
      rankedCandidates: ranked.map((r) => ({
        partnerId: r.partner.id,
        tradeName: r.partner.tradeName,
        distanceKm: r.distanceKm,
        rankScore: r.rankScore,
        quotedTotalDh: r.quotedTotalDh,
        estimatedEtaMinutes: r.estimatedEtaMinutes
      }))
    });
  });
  app.get("/api/network/orders/mine", requireNetworkAuth(["customer", "admin"]), (req, res) => {
    sweepExpiredOffers();
    const list = req.netSession.role === "admin" ? netStore.orders : netStore.orders.filter((o) => o.customerUserId === req.netSession.sub);
    res.json({ orders: list.map(stripOrderSecrets) });
  });
  app.get("/api/network/orders/:id/status", async (req, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    const rawOffers = netStore.offers.filter((o) => o.orderId === order.id);
    const publicOrder = {
      id: order.id,
      dataOrigin: order.dataOrigin,
      routingMode: order.routingMode,
      status: order.status,
      city: order.city,
      plate: order.plate,
      fulfillmentService: order.fulfillmentService,
      assignedPartnerTradeName: order.assignedPartnerTradeName,
      pricingSnapshot: order.pricingSnapshot,
      transitionHistory: order.transitionHistory.map((t) => ({
        from: t.from,
        to: t.to,
        at: t.at,
        role: t.role
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      completedAt: order.completedAt
    };
    const publicOffers = rawOffers.map((o) => ({
      id: o.id,
      orderId: o.orderId,
      partnerTradeName: o.partnerTradeName,
      attemptOrder: o.attemptOrder,
      status: o.status,
      offeredAt: o.offeredAt,
      expiresAt: o.expiresAt,
      respondedAt: o.respondedAt
    }));
    res.json({ order: publicOrder, offers: publicOffers, redacted: true });
  });
  app.post("/api/network/orders/:id/advance-cascade", async (req, res) => {
    const expiredChanged = sweepExpiredOffers();
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    let isAuthorizedOwnerOrAdmin = false;
    const authHeader = req.headers.authorization ?? "";
    const m = authHeader.match(/^Bearer\s+(.+)$/i);
    if (m) {
      const payload = await verifyToken(m[1]);
      if (payload) {
        if (payload.role === "admin" && isAdminTokenActive(payload)) {
          isAuthorizedOwnerOrAdmin = true;
        } else if (payload.typ === "network" && payload.sub === order.customerUserId) {
          isAuthorizedOwnerOrAdmin = true;
        }
      }
    }
    const rawOffers = netStore.offers.filter((o) => o.orderId === order.id);
    if (isAuthorizedOwnerOrAdmin) {
      const { handoffPinHash: _h, handoffPinSalt: _s, ...safeAuthOrder } = order;
      res.json({ order: safeAuthOrder, offers: rawOffers, expiredChanged });
      return;
    }
    const publicOrder = {
      id: order.id,
      dataOrigin: order.dataOrigin,
      routingMode: order.routingMode,
      status: order.status,
      city: order.city,
      plate: order.plate,
      fulfillmentService: order.fulfillmentService,
      assignedPartnerTradeName: order.assignedPartnerTradeName,
      pricingSnapshot: order.pricingSnapshot,
      transitionHistory: order.transitionHistory.map((t) => ({
        from: t.from,
        to: t.to,
        at: t.at,
        role: t.role
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      completedAt: order.completedAt
    };
    const publicOffers = rawOffers.map((o) => ({
      id: o.id,
      orderId: o.orderId,
      partnerTradeName: o.partnerTradeName,
      attemptOrder: o.attemptOrder,
      status: o.status,
      offeredAt: o.offeredAt,
      expiresAt: o.expiresAt,
      respondedAt: o.respondedAt
    }));
    res.json({ order: publicOrder, offers: publicOffers, expiredChanged, redacted: true });
  });
  app.post("/api/network/orders/:id/dispute", requireNetworkAuth(["customer", "partner", "admin"]), (req, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    const session = req.netSession;
    if (session.role === "customer" && order.customerUserId !== session.sub) {
      res.status(403).json({ error: "Acc\xE8s interdit \xE0 cette commande." });
      return;
    }
    if (session.role === "partner" && order.assignedPartnerId !== session.partnerId) {
      res.status(403).json({ error: "Acc\xE8s interdit : cette commande appartient \xE0 un autre atelier." });
      return;
    }
    const reason = String(req.body?.reason ?? "").trim();
    const check = validateNetworkTransition(order, "DISPUTED", session.role, reason);
    if (!check.allowed) {
      res.status(400).json({ error: check.error });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    order.transitionHistory.push({ from: order.status, to: "DISPUTED", at: nowIso, actor: session.displayName, role: session.role, note: reason });
    order.status = "DISPUTED";
    order.updatedAt = nowIso;
    order.dispute = {
      reason,
      openedByRole: session.role,
      openedAt: nowIso,
      status: "open",
      resolutionNote: null,
      resolvedAt: null,
      resolvedBy: null
    };
    const ldg = netStore.ledger.find((l) => l.orderId === order.id);
    if (ldg && ldg.settlementStatus !== "settled") {
      ldg.settlementStatus = "disputed";
      ldg.disputeNote = reason;
    }
    persist();
    res.json({ order: stripOrderSecrets(order) });
  });
  app.post("/api/network/orders/:id/review", requireNetworkAuth(["customer", "admin"]), (req, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    if (req.netSession.role === "customer" && order.customerUserId !== req.netSession.sub) {
      res.status(403).json({ error: "Seul le client de cette commande peut laisser un avis." });
      return;
    }
    if (order.status !== "COMPLETED" || !order.assignedPartnerId) {
      res.status(400).json({ error: "Les avis sont autoris\xE9s uniquement apr\xE8s une commande TERMIN\xC9E v\xE9rifi\xE9e." });
      return;
    }
    if (order.reviewId) {
      res.status(409).json({ error: "Un avis a d\xE9j\xE0 \xE9t\xE9 publi\xE9 pour cette commande." });
      return;
    }
    const rating = Math.round(Number(req.body?.rating));
    const comment = String(req.body?.comment ?? "").trim().slice(0, 400);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: "Note invalide (1 \xE0 5 \xE9toiles)." });
      return;
    }
    const review = {
      id: `REV-${crypto3.randomBytes(3).toString("hex").toUpperCase()}`,
      orderId: order.id,
      partnerId: order.assignedPartnerId,
      customerName: req.netSession.displayName,
      rating,
      comment,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    netStore.reviews.unshift(review);
    order.reviewId = review.id;
    const partner = netStore.partners.find((p) => p.id === order.assignedPartnerId);
    if (partner) {
      const pReviews = netStore.reviews.filter((r) => r.partnerId === partner.id);
      const total = pReviews.reduce((s, r) => s + r.rating, 0);
      partner.ratingCount = pReviews.length;
      partner.ratingAvg = Number((total / pReviews.length).toFixed(2));
    }
    persist();
    res.status(201).json({ review, partnerRatingAvg: partner?.ratingAvg ?? rating });
  });
  app.get("/api/partner/me", requireNetworkAuth(["partner"]), (req, res) => {
    sweepExpiredOffers();
    const partner = netStore.partners.find((p) => p.id === req.netSession.partnerId);
    const myOffers = netStore.offers.filter((o) => o.partnerId === partner.id && o.status === "OFFERED");
    const myOrders = netStore.orders.filter((o) => o.assignedPartnerId === partner.id);
    const myLedger = netStore.ledger.filter((l) => l.partnerId === partner.id);
    const myReviews = netStore.reviews.filter((r) => r.partnerId === partner.id);
    const revenueDh = myLedger.reduce((sum, e) => sum + e.partnerPayoutDh, 0);
    const feesDh = myLedger.reduce((sum, e) => sum + e.commissionAmountDh, 0);
    res.json({
      partner,
      stats: {
        pendingOffers: myOffers.length,
        activeOrders: myOrders.filter((o) => ["ACCEPTED", "IN_PRODUCTION", "READY"].includes(o.status)).length,
        completedOrders: myOrders.filter((o) => o.status === "COMPLETED").length,
        netRevenueDh: Number(revenueDh.toFixed(2)),
        accruedFeesDh: Number(feesDh.toFixed(2))
      },
      reviews: myReviews
    });
  });
  app.patch("/api/partner/me", requireNetworkAuth(["partner"]), (req, res) => {
    const partner = netStore.partners.find((p) => p.id === req.netSession.partnerId);
    const b = req.body ?? {};
    if (typeof b.isOpenManual === "boolean") partner.isOpenManual = b.isOpenManual;
    if (typeof b.dispatchPaused === "boolean") partner.dispatchPaused = b.dispatchPaused;
    if (Number.isFinite(Number(b.dailyCapacity))) {
      partner.dailyCapacity = Math.max(1, Math.min(200, Number(b.dailyCapacity)));
    }
    if (Number.isFinite(Number(b.coverageRadiusKm))) {
      partner.coverageRadiusKm = Math.max(3, Math.min(100, Number(b.coverageRadiusKm)));
    }
    if (b.location) {
      const loc = validLatLng(b.location);
      if (loc) partner.location = loc;
    }
    if (b.services && typeof b.services === "object") {
      partner.services = {
        pickup: Boolean(b.services.pickup),
        delivery: Boolean(b.services.delivery),
        installation: Boolean(b.services.installation)
      };
    }
    if (Array.isArray(b.formatRates)) {
      const allowedFormats = ["car-front", "car-rear", "moto", "special"];
      partner.formatRates = b.formatRates.filter((r) => allowedFormats.includes(r.format)).map((r) => ({
        format: r.format,
        manufacturingPriceDh: Math.max(40, Number(r.manufacturingPriceDh) || 95),
        estimatedEtaMinutes: Math.max(15, Number(r.estimatedEtaMinutes) || 60),
        enabled: Boolean(r.enabled)
      }));
    }
    if (Number.isFinite(Number(b.deliveryFeeDh))) partner.deliveryFeeDh = Math.max(0, Number(b.deliveryFeeDh));
    if (Number.isFinite(Number(b.installationFeeDh))) partner.installationFeeDh = Math.max(0, Number(b.installationFeeDh));
    if (b.hours?.openTime && b.hours?.closeTime) {
      const hhmm = /^\d{2}:\d{2}$/;
      if (hhmm.test(String(b.hours.openTime)) && hhmm.test(String(b.hours.closeTime))) {
        partner.hours = {
          openTime: String(b.hours.openTime),
          closeTime: String(b.hours.closeTime),
          closedDays: Array.isArray(b.hours.closedDays) ? b.hours.closedDays : partner.hours.closedDays
        };
      }
    }
    persist();
    res.json({ partner });
  });
  app.get("/api/partner/offers", requireNetworkAuth(["partner"]), (req, res) => {
    sweepExpiredOffers();
    const myId = req.netSession.partnerId;
    const offers = netStore.offers.filter((o) => o.partnerId === myId).map((o) => {
      const order = netStore.orders.find((ord) => ord.id === o.orderId);
      return {
        ...o,
        city: order?.city ?? "",
        plateFormat: order?.plate.format ?? "car-front",
        quantityMode: order?.plate.quantityMode ?? "pair",
        fulfillmentService: order?.fulfillmentService ?? "pickup"
      };
    });
    res.json({ offers });
  });
  app.post("/api/partner/offers/:offerId/respond", requireNetworkAuth(["partner"]), (req, res) => {
    sweepExpiredOffers();
    const offer = netStore.offers.find((o) => o.id === req.params.offerId);
    if (!offer) {
      res.status(404).json({ error: "Offre introuvable." });
      return;
    }
    if (offer.partnerId !== req.netSession.partnerId) {
      res.status(403).json({ error: "Isolation RBAC : cette offre appartient \xE0 un autre atelier." });
      return;
    }
    if (offer.status !== "OFFERED") {
      res.status(409).json({ error: `Cette offre n\u2019est plus active (statut : ${offer.status}).` });
      return;
    }
    const order = netStore.orders.find((o) => o.id === offer.orderId);
    if (!order) {
      res.status(404).json({ error: "Commande associ\xE9e introuvable." });
      return;
    }
    const action = req.body?.action === "accept" ? "accept" : req.body?.action === "decline" ? "decline" : "";
    if (!action) {
      res.status(400).json({ error: "Action invalide (accept ou decline)." });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const partner = netStore.partners.find((p) => p.id === offer.partnerId);
    if (action === "accept") {
      if (order.status !== "OFFERED") {
        res.status(409).json({ error: `Commande d\xE9j\xE0 trait\xE9e (statut : ${order.status}).` });
        return;
      }
      if (partner.status !== "ACTIVE_PARTNER" || partner.dispatchPaused || !partner.isOpenManual || partner.todayOrderCount >= partner.dailyCapacity) {
        res.status(409).json({ error: "Votre atelier n\u2019est plus disponible pour accepter cette offre." });
        return;
      }
      offer.status = "ACCEPTED";
      offer.respondedAt = nowIso;
      for (const other of netStore.offers) {
        if (other.orderId === order.id && other.id !== offer.id && other.status === "OFFERED") {
          other.status = "SUPERSEDED";
        }
      }
      order.status = "ACCEPTED";
      order.assignedPartnerId = partner.id;
      order.assignedPartnerTradeName = partner.tradeName;
      order.updatedAt = nowIso;
      order.transitionHistory.push({
        from: "OFFERED",
        to: "ACCEPTED",
        at: nowIso,
        actor: partner.tradeName,
        role: "partner",
        note: `Offre #${offer.attemptOrder} accept\xE9e.`
      });
      partner.todayOrderCount += 1;
      persist();
      res.json({ offer, order: stripOrderSecrets(order), cascadedOffer: null });
      return;
    }
    const reason = String(req.body?.reason ?? "Atelier indisponible").trim().slice(0, 160);
    offer.status = "DECLINED";
    offer.respondedAt = nowIso;
    offer.declineReason = reason;
    order.transitionHistory.push({
      from: "OFFERED",
      to: "REJECTED",
      at: nowIso,
      actor: partner.tradeName,
      role: "partner",
      note: `Offre #${offer.attemptOrder} refus\xE9e : ${reason}`
    });
    const nextOffer = createOfferForOrder(order, order.rankedCandidateIds, offer.attemptOrder + 1);
    if (!nextOffer) {
      order.status = "EXPIRED";
      order.updatedAt = nowIso;
    }
    persist();
    res.json({ offer, order: stripOrderSecrets(order), cascadedOffer: nextOffer });
  });
  app.get("/api/partner/orders", requireNetworkAuth(["partner"]), (req, res) => {
    const myId = req.netSession.partnerId;
    const orders = netStore.orders.filter((o) => o.assignedPartnerId === myId);
    res.json({ orders: orders.map(stripOrderSecrets) });
  });
  app.post("/api/partner/orders/:id/transition", requireNetworkAuth(["partner"]), (req, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    if (order.assignedPartnerId !== req.netSession.partnerId) {
      res.status(403).json({ error: "Isolation RBAC : commande non assign\xE9e \xE0 votre atelier." });
      return;
    }
    const nextStatus = String(req.body?.status ?? "");
    const note = String(req.body?.note ?? "").trim();
    if (nextStatus === "COMPLETED" && order.status === "COMPLETED") {
      const existingLedger = netStore.ledger.find((l) => l.orderId === order.id) ?? null;
      res.json({ order: stripOrderSecrets(order), ledgerEntry: existingLedger, idempotentReplay: true });
      return;
    }
    const check = validateNetworkTransition(order, nextStatus, "partner", note);
    if (!check.allowed) {
      res.status(400).json({ error: check.error });
      return;
    }
    if (nextStatus === "COMPLETED" && netStore.config.requirePinOnHandoff && (order.handoffPinHash && order.handoffPinSalt)) {
      const partnerId = req.netSession.partnerId;
      if (pinLimiter.isLocked(partnerId, order.id)) {
        res.status(429).json({ error: "Trop de tentatives PIN erron\xE9es. Compte verrouill\xE9 15 minutes." });
        return;
      }
      const providedPin = String(req.body?.handoffPin ?? "").trim();
      const ok = verifySecretScrypt(providedPin, order.handoffPinSalt, order.handoffPinHash);
      if (!ok) {
        const fail = pinLimiter.recordFailure(partnerId, order.id);
        if (fail.locked) {
          res.status(429).json({ error: "5 tentatives erron\xE9es : validation PIN bloqu\xE9e 15 minutes." });
          return;
        }
        res.status(400).json({ error: `Code PIN de remise incorrect (${fail.remaining} essai(s) restant(s)).` });
        return;
      }
      pinLimiter.reset(partnerId, order.id);
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    order.transitionHistory.push({
      from: order.status,
      to: nextStatus,
      at: nowIso,
      actor: req.netSession.displayName,
      role: "partner",
      note: note || void 0
    });
    order.status = nextStatus;
    order.updatedAt = nowIso;
    let ledgerEntry = null;
    if (nextStatus === "COMPLETED") {
      order.completedAt = nowIso;
      ledgerEntry = lockLedgerOnce(order, req.netSession.displayName);
    }
    persist();
    res.json({
      order: stripOrderSecrets(order),
      ledgerEntry,
      whatsappNotify: makeOrderWaLink(
        order.customerPhone,
        `Bonjour ${order.customerName}, votre commande BLAKTY ${order.id} est maintenant : ${nextStatus}.`
      )
    });
  });
  app.get("/api/partner/ledger", requireNetworkAuth(["partner"]), (req, res) => {
    const myId = req.netSession.partnerId;
    res.json({ entries: netStore.ledger.filter((l) => l.partnerId === myId) });
  });
  app.post("/api/partner/orders/:id/kyc/signed-url", requireNetworkAuth(["partner"]), async (req, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    if (order.assignedPartnerId !== req.netSession.partnerId) {
      res.status(403).json({ error: "Isolation RBAC : acc\xE8s KYC interdit pour un autre atelier." });
      return;
    }
    if (!order.kycDocument || order.kycDocument.status === "purged") {
      res.status(404).json({ error: "Aucun document KYC actif sur cette commande." });
      return;
    }
    const ttlSeconds = 120;
    const token = await signToken({
      kind: "network_kyc",
      orderId: order.id,
      docId: order.kycDocument.id,
      storageKey: order.kycDocument.storageKey,
      exp: Date.now() + ttlSeconds * 1e3
    });
    res.json({ url: `/api/kyc/signed/${encodeURIComponent(token)}`, ttlSeconds });
  });
  app.get("/api/admin/network/partners", requireNetworkAuth(["admin"]), (_req, res) => {
    res.json({ partners: netStore.partners, config: netStore.config });
  });
  app.post("/api/admin/network/partners/:id/status", requireNetworkAuth(["admin"]), (req, res) => {
    const partner = netStore.partners.find((p) => p.id === req.params.id);
    if (!partner) {
      res.status(404).json({ error: "Partenaire introuvable." });
      return;
    }
    const next = String(req.body?.status ?? "");
    const reason = String(req.body?.reason ?? "").trim();
    if (!["REGISTERED", "VERIFIED", "ACTIVE_PARTNER", "SUSPENDED"].includes(next)) {
      res.status(400).json({ error: "Statut partenaire invalide." });
      return;
    }
    if (next === "ACTIVE_PARTNER" && (partner.status === "REGISTERED" || !partner.verifiedAt)) {
      res.status(400).json({
        error: "Validation obligatoire : un partenaire doit d\u2019abord passer par VERIFIED avant ACTIVE_PARTNER."
      });
      return;
    }
    if (next === "SUSPENDED" && reason.length < 4) {
      res.status(400).json({ error: "Motif obligatoire (4 caract\xE8res min.) pour suspendre un partenaire." });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    partner.status = next;
    if (next === "VERIFIED") partner.verifiedAt = nowIso;
    if (next === "ACTIVE_PARTNER") {
      partner.activatedAt = nowIso;
      partner.dispatchPaused = false;
      partner.suspendedReason = null;
    }
    if (next === "SUSPENDED") {
      partner.dispatchPaused = true;
      partner.suspendedReason = reason;
    }
    if (Number.isFinite(Number(req.body?.commissionRatePct))) {
      partner.commissionRatePct = Math.max(0, Math.min(50, Number(req.body.commissionRatePct)));
    }
    persist();
    recordAudit({
      actor: req.netSession.displayName,
      role: "admin",
      category: "rbac",
      action: `Partenaire -> ${next}`,
      target: partner.id,
      details: `${partner.tradeName}${reason ? ` \u2014 ${reason}` : ""}`,
      severity: next === "SUSPENDED" ? "warning" : "info"
    });
    res.json({ partner });
  });
  app.post("/api/admin/network/partners/:id/doc-signed-url", requireNetworkAuth(["admin"]), async (req, res) => {
    const partner = netStore.partners.find((p) => p.id === req.params.id);
    const docId = String(req.body?.docId ?? "");
    const doc = partner?.verificationDocs.find((d) => d.id === docId);
    if (!partner || !doc || doc.status === "purged") {
      res.status(404).json({ error: "Justificatif partenaire introuvable." });
      return;
    }
    const token = await signToken({
      kind: "partner_doc",
      orderId: partner.id,
      docId: doc.id,
      storageKey: doc.storageKey,
      exp: Date.now() + 120 * 1e3
    });
    res.json({ url: `/api/kyc/signed/${encodeURIComponent(token)}`, ttlSeconds: 120 });
  });
  app.get("/api/admin/network/orders", requireNetworkAuth(["admin"]), (_req, res) => {
    sweepExpiredOffers();
    res.json({ orders: netStore.orders.map(stripOrderSecrets), offers: netStore.offers });
  });
  app.post("/api/admin/network/orders/:id/override-partner", requireNetworkAuth(["admin"]), (req, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    const partnerId = String(req.body?.partnerId ?? "");
    const partner = netStore.partners.find((p) => p.id === partnerId);
    if (!order || !partner) {
      res.status(404).json({ error: "Commande ou partenaire introuvable." });
      return;
    }
    if (partner.status !== "ACTIVE_PARTNER") {
      res.status(400).json({ error: "Seul un partenaire ACTIVE_PARTNER peut recevoir une commande forc\xE9e." });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const prevPartner = order.assignedPartnerTradeName ?? "aucun";
    const prevStatus = order.status;
    for (const offer of netStore.offers) {
      if (offer.orderId === order.id && offer.status === "OFFERED") {
        offer.status = "SUPERSEDED";
        offer.respondedAt = nowIso;
      }
    }
    order.assignedPartnerId = partner.id;
    order.assignedPartnerTradeName = partner.tradeName;
    if (order.status === "REQUESTED" || order.status === "OFFERED" || order.status === "EXPIRED" || order.status === "REJECTED") {
      order.status = "ACCEPTED";
    }
    order.updatedAt = nowIso;
    order.transitionHistory.push({
      from: prevStatus,
      to: order.status,
      at: nowIso,
      actor: req.netSession.displayName,
      role: "admin",
      note: `Routage forc\xE9 Admin : ${prevPartner} \u2192 ${partner.tradeName}.`
    });
    persist();
    recordAudit({
      actor: req.netSession.displayName,
      role: "admin",
      category: "orders",
      action: "Override partenaire Admin",
      target: order.id,
      details: `${prevPartner} \u2192 ${partner.tradeName} (${prevStatus} \u2192 ${order.status})`,
      severity: "warning"
    });
    res.json({ order: stripOrderSecrets(order) });
  });
  app.post("/api/admin/network/orders/:id/resolve-dispute", requireNetworkAuth(["admin"]), (req, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order || !order.dispute) {
      res.status(404).json({ error: "Litige introuvable sur cette commande." });
      return;
    }
    if (order.dispute.status !== "open") {
      res.status(409).json({ error: `Ce litige est d\xE9j\xE0 r\xE9solu (${order.dispute.status}).` });
      return;
    }
    const resolution = String(req.body?.resolution ?? "resolved_partner");
    const note = String(req.body?.note ?? "").trim();
    if (note.length < 4) {
      res.status(400).json({ error: "Note de r\xE9solution obligatoire (4 caract\xE8res min.)." });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const prevStatus = order.status;
    order.dispute.status = resolution === "refunded" ? "refunded" : resolution === "resolved_customer" ? "resolved_customer" : "resolved_partner";
    order.dispute.resolutionNote = note;
    order.dispute.resolvedAt = nowIso;
    order.dispute.resolvedBy = req.netSession.displayName;
    order.status = resolution === "refunded" ? "REFUNDED" : "COMPLETED";
    order.updatedAt = nowIso;
    order.transitionHistory.push({
      from: prevStatus,
      to: order.status,
      at: nowIso,
      actor: req.netSession.displayName,
      role: "admin",
      note: `Litige r\xE9solu (${order.dispute.status}) : ${note}`
    });
    if (order.status === "COMPLETED") {
      if (!order.completedAt) order.completedAt = nowIso;
      lockLedgerOnce(order, req.netSession.displayName);
    }
    const ldg = netStore.ledger.find((l) => l.orderId === order.id);
    if (ldg) {
      ldg.settlementStatus = resolution === "refunded" ? "refunded" : ldg.settlementStatus === "settled" ? "settled" : "accrued";
      ldg.disputeNote = note;
    }
    persist();
    recordAudit({
      actor: req.netSession.displayName,
      role: "admin",
      category: "orders",
      action: `Litige r\xE9solu (${order.dispute.status})`,
      target: order.id,
      details: note,
      severity: resolution === "refunded" ? "warning" : "success"
    });
    res.json({ order: stripOrderSecrets(order) });
  });
  app.get("/api/admin/network/ledger", requireNetworkAuth(["admin"]), (_req, res) => {
    res.json({ entries: netStore.ledger });
  });
  app.post("/api/admin/network/ledger/:id/settle", requireNetworkAuth(["admin"]), (req, res) => {
    const entry = netStore.ledger.find((l) => l.ledgerId === req.params.id);
    if (!entry) {
      res.status(404).json({ error: "\xC9criture ledger introuvable." });
      return;
    }
    if (entry.settlementStatus === "settled") {
      res.status(409).json({ error: "Cette \xE9criture est d\xE9j\xE0 r\xE9gl\xE9e." });
      return;
    }
    if (entry.settlementStatus === "refunded" || entry.settlementStatus === "disputed") {
      res.status(409).json({ error: `Impossible de r\xE9gler une \xE9criture au statut ${entry.settlementStatus}.` });
      return;
    }
    entry.settlementStatus = "settled";
    entry.settledAt = (/* @__PURE__ */ new Date()).toISOString();
    entry.settledBy = req.netSession.displayName;
    persist();
    recordAudit({
      actor: req.netSession.displayName,
      role: "admin",
      category: "pricing",
      action: "R\xE8glement ledger partenaire",
      target: entry.ledgerId,
      details: `Commande ${entry.orderRef} \xB7 net ${entry.partnerPayoutDh} DH / frais ${entry.commissionAmountDh} DH`,
      severity: "success"
    });
    res.json({ entry });
  });
  app.put("/api/admin/network/config", requireNetworkAuth(["admin"]), (req, res) => {
    const b = req.body ?? {};
    if (Array.isArray(b.pilotCities)) {
      netStore.config.pilotCities = b.pilotCities.map((c) => String(c).trim()).filter(Boolean);
    }
    if (typeof b.restrictToPilotCities === "boolean") {
      netStore.config.restrictToPilotCities = b.restrictToPilotCities;
    }
    if (Number.isFinite(Number(b.defaultOfferTtlSeconds))) {
      netStore.config.defaultOfferTtlSeconds = Math.max(30, Math.min(3600, Number(b.defaultOfferTtlSeconds)));
    }
    if (Number.isFinite(Number(b.maxCascadeAttempts))) {
      netStore.config.maxCascadeAttempts = Math.max(1, Math.min(10, Number(b.maxCascadeAttempts)));
    }
    if (Number.isFinite(Number(b.defaultCommissionRatePct))) {
      netStore.config.defaultCommissionRatePct = Math.max(0, Math.min(50, Number(b.defaultCommissionRatePct)));
    }
    if (typeof b.requirePinOnHandoff === "boolean") {
      netStore.config.requirePinOnHandoff = b.requirePinOnHandoff;
    }
    netStore.config.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    netStore.config.updatedBy = req.netSession.displayName;
    persist();
    res.json({ config: netStore.config });
  });
  app.get("/api/admin/network/export/:resource", requireNetworkAuth(["admin"]), (req, res) => {
    const format = req.query.format === "json" ? "json" : "csv";
    if (req.params.resource === "ledger") {
      if (format === "json") {
        res.setHeader("Content-Disposition", 'attachment; filename="blakty-commission-ledger.json"');
        res.json(netStore.ledger);
        return;
      }
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="blakty-commission-ledger.csv"');
      res.send(exportCommissionLedgerToCsv(netStore.ledger));
      return;
    }
    if (req.params.resource === "partners") {
      if (format === "json") {
        res.setHeader("Content-Disposition", 'attachment; filename="blakty-partners.json"');
        res.json(netStore.partners);
        return;
      }
      const headers = ["ID", "Origine", "Statut", "Nom commercial", "Ville", "Commission %", "Capacit\xE9", "Note"];
      const rows = [
        headers.map(sanitizeCsvCell).join(";"),
        ...netStore.partners.map(
          (p) => [p.id, p.dataOrigin, p.status, p.tradeName, p.city, p.commissionRatePct, p.dailyCapacity, p.ratingAvg].map(sanitizeCsvCell).join(";")
        )
      ];
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="blakty-partners.csv"');
      res.send(rows.join("\n"));
      return;
    }
    res.status(404).json({ error: "Ressource exportable inconnue." });
  });
  return { netStore, sweepExpiredOffers };
}

// src/lib/placesService.ts
var DEFAULT_DISCOVERY_CITY = "Oujda";
var DISCOVERY_CITY_CENTERS = {
  Oujda: { labelFr: "Oujda (Pilote)", labelAr: "\u0648\u062C\u062F\u0629 (\u062A\u062C\u0631\u064A\u0628\u064A)", center: { lat: 34.6814, lng: -1.9086 } },
  Berkane: { labelFr: "Berkane", labelAr: "\u0628\u0631\u0643\u0627\u0646", center: { lat: 34.92, lng: -2.32 } },
  Nador: { labelFr: "Nador", labelAr: "\u0627\u0644\u0646\u0627\u0638\u0648\u0631", center: { lat: 35.1681, lng: -2.9335 } },
  Casablanca: { labelFr: "Casablanca", labelAr: "\u0627\u0644\u062F\u0627\u0631 \u0627\u0644\u0628\u064A\u0636\u0627\u0621", center: { lat: 33.5731, lng: -7.5898 } },
  Rabat: { labelFr: "Rabat", labelAr: "\u0627\u0644\u0631\u0628\u0627\u0637", center: { lat: 34.0209, lng: -6.8416 } },
  Tanger: { labelFr: "Tanger", labelAr: "\u0637\u0646\u062C\u0629", center: { lat: 35.7595, lng: -5.834 } },
  F\u00E8s: { labelFr: "F\xE8s", labelAr: "\u0641\u0627\u0633", center: { lat: 34.0181, lng: -5.0078 } },
  Marrakech: { labelFr: "Marrakech", labelAr: "\u0645\u0631\u0627\u0643\u0634", center: { lat: 31.6295, lng: -7.9811 } }
};
function buildGoogleDirectionsUrl(lat, lng, placeId) {
  const params = new URLSearchParams({
    api: "1",
    destination: `${lat},${lng}`
  });
  if (placeId && !placeId.startsWith("seed-")) {
    params.set("destination_place_id", placeId);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
var SEED_PILOT_WORKSHOPS = [
  {
    id: "pub-seed-oujda-01",
    kind: "PUBLIC_LISTING",
    placeId: "seed-oujda-plaque-centre",
    source: "SEED_PILOT_DATA",
    name: "Atelier Signalisation Auto (Exemple D\xE9mo \u2014 Oujda)",
    city: "Oujda",
    address: "Quartier Lazaret, secteur atelier auto, Oujda (adresse illustrative)",
    location: { lat: 34.6889, lng: -1.9154 },
    phone: "+212 5 36 00 01 01",
    rating: null,
    ratingCount: 0,
    isOpenNow: true,
    hoursLabel: "Horaires non v\xE9rifi\xE9s (d\xE9mo)",
    businessStatus: "OPERATIONAL",
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(34.6889, -1.9154),
    claimable: true,
    verificationNote: "DEMO / NON V\xC9RIFI\xC9"
  },
  {
    id: "pub-seed-oujda-02",
    kind: "PUBLIC_LISTING",
    placeId: "seed-oujda-graveur-med",
    source: "SEED_PILOT_DATA",
    name: "Gravure & Plaques de l\u2019Oriental (Exemple D\xE9mo \u2014 Oujda)",
    city: "Oujda",
    address: "Axe Boulevard Derfoufi, Oujda (adresse illustrative)",
    location: { lat: 34.6762, lng: -1.9012 },
    phone: "+212 5 36 00 01 02",
    rating: null,
    ratingCount: 0,
    isOpenNow: false,
    hoursLabel: "Horaires non v\xE9rifi\xE9s (d\xE9mo)",
    businessStatus: "OPERATIONAL",
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(34.6762, -1.9012),
    claimable: true,
    verificationNote: "DEMO / NON V\xC9RIFI\xC9"
  },
  {
    id: "pub-seed-berkane-01",
    kind: "PUBLIC_LISTING",
    placeId: "seed-berkane-signalisation",
    source: "SEED_PILOT_DATA",
    name: "Service Immatriculation Locale (Exemple D\xE9mo \u2014 Berkane)",
    city: "Berkane",
    address: "Zone commerciale centre, Berkane (adresse illustrative)",
    location: { lat: 34.9225, lng: -2.3168 },
    phone: "+212 5 36 00 02 01",
    rating: null,
    ratingCount: 0,
    isOpenNow: true,
    hoursLabel: "Horaires non v\xE9rifi\xE9s (d\xE9mo)",
    businessStatus: "OPERATIONAL",
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(34.9225, -2.3168),
    claimable: true,
    verificationNote: "DEMO / NON V\xC9RIFI\xC9"
  },
  {
    id: "pub-seed-nador-01",
    kind: "PUBLIC_LISTING",
    placeId: "seed-nador-auto-plaque",
    source: "SEED_PILOT_DATA",
    name: "Atelier Plaques & Accessoires Rif (Exemple D\xE9mo \u2014 Nador)",
    city: "Nador",
    address: "Avenue principale, Nador (adresse illustrative)",
    location: { lat: 35.1712, lng: -2.9284 },
    phone: null,
    rating: null,
    ratingCount: 0,
    isOpenNow: null,
    hoursLabel: "Horaires non v\xE9rifi\xE9s (d\xE9mo)",
    businessStatus: "OPERATIONAL",
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(35.1712, -2.9284),
    claimable: true,
    verificationNote: "DEMO / NON V\xC9RIFI\xC9"
  },
  {
    id: "pub-seed-casa-01",
    kind: "PUBLIC_LISTING",
    placeId: "seed-casa-signalisation-maarif",
    source: "SEED_PILOT_DATA",
    name: "Atelier Gravure Auto (Exemple D\xE9mo \u2014 Casablanca)",
    city: "Casablanca",
    address: "Secteur Ma\xE2rif, Casablanca (adresse illustrative)",
    location: { lat: 33.5824, lng: -7.6321 },
    phone: "+212 5 22 00 03 01",
    rating: null,
    ratingCount: 0,
    isOpenNow: true,
    hoursLabel: "Horaires non v\xE9rifi\xE9s (d\xE9mo)",
    businessStatus: "OPERATIONAL",
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(33.5824, -7.6321),
    claimable: true,
    verificationNote: "DEMO / NON V\xC9RIFI\xC9"
  },
  {
    id: "pub-seed-rabat-01",
    kind: "PUBLIC_LISTING",
    placeId: "seed-rabat-plaque-agdal",
    source: "SEED_PILOT_DATA",
    name: "Graveur Plaques Capitale (Exemple D\xE9mo \u2014 Rabat)",
    city: "Rabat",
    address: "Secteur Agdal, Rabat (adresse illustrative)",
    location: { lat: 34.0012, lng: -6.8474 },
    phone: null,
    rating: null,
    ratingCount: 0,
    isOpenNow: null,
    hoursLabel: "Horaires non v\xE9rifi\xE9s (d\xE9mo)",
    businessStatus: "OPERATIONAL",
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(34.0012, -6.8474),
    claimable: true,
    verificationNote: "DEMO / NON V\xC9RIFI\xC9"
  }
];

// server/workshopDiscoveryRoutes.ts
var CACHE_TTL_MS = 5 * 60 * 1e3;
var PLACES_SEARCH_TEXT_ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
var PLACES_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.businessStatus",
  "places.googleMapsUri",
  "places.googleMapsLinks.directionsUri",
  "places.rating",
  "places.userRatingCount",
  "places.currentOpeningHours.openNow",
  "places.regularOpeningHours.openNow",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber"
].join(",");
function resolveCityCenter(city) {
  return DISCOVERY_CITY_CENTERS[city]?.center ?? PILOT_CITY_CENTERS[city]?.center ?? DISCOVERY_CITY_CENTERS[DEFAULT_DISCOVERY_CITY].center;
}
function mapGooglePlace(place, fallbackCity) {
  const lat = place.location?.latitude;
  const lng = place.location?.longitude;
  if (!place.id || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const openNow = typeof place.currentOpeningHours?.openNow === "boolean" ? place.currentOpeningHours.openNow : typeof place.regularOpeningHours?.openNow === "boolean" ? place.regularOpeningHours.openNow : null;
  const phone = place.internationalPhoneNumber || place.nationalPhoneNumber || null;
  return {
    id: `pub-gp-${place.id}`,
    kind: "PUBLIC_LISTING",
    placeId: place.id,
    source: "google_places",
    name: place.displayName?.text?.trim() || "Atelier (fiche publique Google)",
    city: fallbackCity,
    address: place.formattedAddress?.trim() || fallbackCity,
    location: { lat: Number(lat), lng: Number(lng) },
    phone,
    rating: typeof place.rating === "number" ? place.rating : null,
    ratingCount: typeof place.userRatingCount === "number" ? place.userRatingCount : 0,
    isOpenNow: openNow,
    hoursLabel: openNow === true ? "Ouvert" : openNow === false ? "Ferm\xE9" : null,
    businessStatus: place.businessStatus ?? null,
    googleMapsUri: place.googleMapsUri ?? null,
    directionsUrl: place.googleMapsLinks?.directionsUri || buildGoogleDirectionsUrl(Number(lat), Number(lng), place.id),
    claimable: true,
    verificationNote: "Fiche publique Google"
  };
}
function buildSeedFallback(city, center, query) {
  const q = query.trim().toLowerCase();
  let pool = SEED_PILOT_WORKSHOPS.filter(
    (item) => city === "All" || item.city.toLowerCase() === city.toLowerCase()
  );
  if (pool.length === 0) {
    pool = [...SEED_PILOT_WORKSHOPS].sort(
      (a, b) => haversineDistanceKm(center, a.location) - haversineDistanceKm(center, b.location)
    ).slice(0, 2);
  }
  if (q && !/plaque|graveur|signalisation|auto|immatricul/.test(q)) {
    const matched = pool.filter(
      (item) => `${item.name} ${item.address} ${item.city}`.toLowerCase().includes(q)
    );
    if (matched.length > 0) return matched;
  }
  return pool;
}
function mountWorkshopDiscoveryRoutes({
  app,
  getPartners,
  fetchFn = fetch,
  apiKeyOverride
}) {
  const cache = new LruTtlCache(500, 6e4);
  app.get("/api/network/workshops/discover", async (req, res) => {
    const cityParam = String(req.query.city ?? DEFAULT_DISCOVERY_CITY).trim() || DEFAULT_DISCOVERY_CITY;
    const rawQuery = String(req.query.q ?? "").trim().slice(0, 120);
    const openNowOnly = req.query.openNow === "true";
    const rawService = String(req.query.service ?? "").trim();
    const serviceFilter = rawService === "delivery" || rawService === "installation" || rawService === "pickup" ? rawService : null;
    const rawFormat = String(req.query.format ?? "car-front");
    const format = rawFormat === "car-rear" || rawFormat === "moto" || rawFormat === "special" ? rawFormat : "car-front";
    const rawQty = String(req.query.quantityMode ?? "pair");
    const quantityMode = rawQty === "single" || rawQty === "moto" ? rawQty : "pair";
    const lang = req.query.lang === "ar" ? "ar" : "fr";
    const parsedLat = Number(req.query.lat);
    const parsedLng = Number(req.query.lng);
    const center = Number.isFinite(parsedLat) && Number.isFinite(parsedLng) && Math.abs(parsedLat) <= 90 && Math.abs(parsedLng) <= 180 && req.query.lat !== void 0 && req.query.lng !== void 0 ? { lat: parsedLat, lng: parsedLng } : resolveCityCenter(cityParam);
    const parsedRadiusKm = Number(req.query.radiusKm);
    const radiusKm = Number.isFinite(parsedRadiusKm) && parsedRadiusKm >= 1 && parsedRadiusKm <= 50 ? parsedRadiusKm : 20;
    const radiusMeters = Math.round(radiusKm * 1e3);
    const activePartners = getPartners().filter((p) => p.status === "ACTIVE_PARTNER").filter((p) => cityParam === "All" || p.city.toLowerCase() === cityParam.toLowerCase()).filter((p) => !serviceFilter ? true : Boolean(p.services[serviceFilter])).filter((p) => {
      if (!rawQuery) return true;
      const q = rawQuery.toLowerCase();
      return `${p.tradeName} ${p.city} ${p.address}`.toLowerCase().includes(q) || /plaque|graveur|signalisation|immatricul/.test(q);
    });
    const claimedPlaceIds = new Set(
      activePartners.map((p) => p.googlePlaceId).filter((id) => Boolean(id))
    );
    const partnerListings = activePartners.map((p) => {
      const quote = computePartnerQuote(p, format, quantityMode, serviceFilter ?? "pickup");
      const openNow = getPartnerAvailability(p) === "open";
      return {
        id: `partner-${p.id}`,
        kind: "ACTIVE_PARTNER",
        partnerId: p.id,
        dataOrigin: p.dataOrigin,
        name: p.tradeName,
        city: p.city,
        address: p.address,
        location: p.location,
        distanceKm: haversineDistanceKm(center, p.location),
        phone: p.phone,
        whatsapp: p.whatsapp,
        rating: p.ratingCount > 0 ? p.ratingAvg : null,
        ratingCount: p.ratingCount,
        isOpenNow: openNow,
        hoursLabel: `${p.hours.openTime}\u2013${p.hours.closeTime}`,
        services: p.services,
        verifiedPriceDh: quote?.totalDh ?? null,
        deliveryFeeDh: p.deliveryFeeDh,
        installationFeeDh: p.installationFeeDh,
        estimatedEtaMinutes: quote?.etaMinutes ?? null,
        coverageRadiusKm: p.coverageRadiusKm,
        directionsUrl: buildGoogleDirectionsUrl(p.location.lat, p.location.lng, p.googlePlaceId),
        googlePlaceId: p.googlePlaceId ?? null
      };
    }).filter((p) => !openNowOnly ? true : p.isOpenNow === true).sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    const apiKey = (apiKeyOverride !== void 0 ? apiKeyOverride : process.env.GOOGLE_MAPS_API_KEY || "").trim();
    if (apiKeyOverride === void 0 && !apiKey) {
      res.status(500).json({
        error: "GOOGLE_MAPS_API_KEY manquant c\xF4t\xE9 serveur (le repli vers VITE_GOOGLE_MAPS_API_KEY est interdit)."
      });
      return;
    }
    const searchQuery = rawQuery ? `${rawQuery}${cityParam !== "All" ? ` ${cityParam}` : " Maroc"}` : `plaque immatriculation graveur signalisation auto ${cityParam === "All" ? "Oujda" : cityParam} Maroc`;
    let rawPublic = [];
    let mode = "fallback";
    let fallbackReason;
    let quotaExceeded = false;
    if (!apiKey) {
      rawPublic = buildSeedFallback(cityParam, center, rawQuery);
      fallbackReason = "Cl\xE9 Google Places API non configur\xE9e c\xF4t\xE9 serveur \u2014 affichage des exemples DEMO / NON V\xC9RIFI\xC9.";
    } else {
      const cacheKey = `${lang}|${center.lat.toFixed(2)}|${center.lng.toFixed(2)}|${radiusMeters}|${searchQuery.toLowerCase()}`;
      const cached = cache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        rawPublic = cached.places;
        mode = cached.mode;
        fallbackReason = cached.fallbackReason;
        quotaExceeded = Boolean(cached.quotaExceeded);
      } else {
        try {
          const response = await fetchFn(PLACES_SEARCH_TEXT_ENDPOINT, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Goog-Api-Key": apiKey,
              "X-Goog-FieldMask": PLACES_FIELD_MASK
            },
            body: JSON.stringify({
              textQuery: searchQuery,
              languageCode: lang,
              regionCode: "ma",
              pageSize: 12,
              locationBias: {
                circle: {
                  center: { latitude: center.lat, longitude: center.lng },
                  radius: Math.min(5e4, Math.max(1e3, radiusMeters))
                }
              }
            })
          });
          if (!response.ok) {
            let upstreamStatus = "";
            try {
              const errBody = await response.json();
              upstreamStatus = errBody?.error?.status ?? "";
            } catch {
            }
            if (response.status === 429 || upstreamStatus === "RESOURCE_EXHAUSTED") {
              quotaExceeded = true;
              fallbackReason = "Quota Google Places API atteint \u2014 bascule temporaire sur les exemples DEMO / NON V\xC9RIFI\xC9.";
            } else {
              fallbackReason = `Service Google Places indisponible (${response.status}) \u2014 affichage des exemples DEMO / NON V\xC9RIFI\xC9.`;
            }
            rawPublic = buildSeedFallback(cityParam, center, rawQuery);
            mode = "fallback";
            cache.set(
              cacheKey,
              {
                expiresAt: Date.now() + 6e4,
                // short negative cache prevents retry loops
                places: rawPublic,
                mode,
                fallbackReason,
                quotaExceeded
              },
              6e4
            );
          } else {
            const payload = await response.json();
            const mapped = (payload.places ?? []).map((pl) => mapGooglePlace(pl, cityParam === "All" ? DEFAULT_DISCOVERY_CITY : cityParam)).filter((x) => Boolean(x));
            rawPublic = mapped;
            mode = "live";
            cache.set(
              cacheKey,
              {
                expiresAt: Date.now() + CACHE_TTL_MS,
                places: rawPublic,
                mode
              },
              CACHE_TTL_MS
            );
          }
        } catch {
          rawPublic = buildSeedFallback(cityParam, center, rawQuery);
          mode = "fallback";
          fallbackReason = "Connexion Google Places impossible \u2014 affichage des exemples DEMO / NON V\xC9RIFI\xC9.";
        }
      }
    }
    const publicListings = serviceFilter === "delivery" || serviceFilter === "installation" ? [] : rawPublic.filter((item) => !claimedPlaceIds.has(item.placeId)).map((item) => ({
      ...item,
      distanceKm: haversineDistanceKm(center, item.location)
    })).filter((item) => !openNowOnly ? true : item.isOpenNow === true).sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
    const merged = [...partnerListings, ...publicListings];
    const responseBody = {
      listings: merged,
      meta: {
        mode,
        googleConfigured: Boolean(apiKey),
        fallbackReason,
        quotaExceeded: quotaExceeded || void 0,
        center,
        city: cityParam,
        radiusMeters,
        query: searchQuery,
        partnerCount: partnerListings.length,
        publicCount: publicListings.length
      }
    };
    res.json(responseBody);
  });
}

// server/openapiDocs.ts
var openApiUrl = new URL("../packages/contracts/openapi.json", import.meta.url);
function mountOpenApiDocs(app, enabled) {
  if (!enabled) return;
  app.get("/api-docs/openapi.json", (_req, res) => {
    res.type("application/json").setHeader("Cache-Control", "no-store");
    res.sendFile(openApiUrl.pathname);
  });
  app.get("/api-docs", (_req, res) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; img-src 'self' data:; connect-src 'self'"
    );
    res.setHeader("Cache-Control", "no-store");
    res.type("html").send(`<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>BLAKTY API \u2014 Swagger UI (dev local)</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css">
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.addEventListener('load', () => {
        window.ui = SwaggerUIBundle({
          url: '/api-docs/openapi.json',
          dom_id: '#swagger-ui',
          deepLinking: true
        });
      });
    </script>
  </body>
</html>`);
  });
}

// src/lib/pricingEngine.ts
var DEFAULT_EXTENDED_PRICING = {
  version: 1,
  currency: "MAD",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  installationOujdaFeeDh: 40,
  installationOujdaActive: true,
  plates: [
    {
      id: "plate-car-front",
      vehicleKind: "car",
      label: "Voiture Avant (520 \xD7 110 mm)",
      sublabel: "Format unifi\xE9 1 ligne aluminium embouti",
      basePriceDh: 99,
      finishSurchargeDh: 0,
      active: true
    },
    {
      id: "plate-car-rear",
      vehicleKind: "car",
      label: "Voiture Arri\xE8re (300 \xD7 210 mm)",
      sublabel: "Format unifi\xE9 2 lignes aluminium embouti",
      basePriceDh: 99,
      finishSurchargeDh: 0,
      active: true
    },
    {
      id: "plate-car-pair",
      vehicleKind: "car",
      label: "Paire Voiture (Avant + Arri\xE8re)",
      sublabel: "Pack duo standard",
      basePriceDh: 189,
      finishSurchargeDh: 0,
      active: true
    },
    {
      id: "plate-moto",
      vehicleKind: "moto",
      label: "Moto / Cyclomoteur (180 \xD7 200 mm)",
      sublabel: "Format 2 lignes compatible",
      basePriceDh: 89,
      finishSurchargeDh: 0,
      active: true
    },
    {
      id: "plate-moto-option-rivets",
      vehicleKind: "moto",
      label: "Option Moto \u2014 Kit fixation inox",
      sublabel: "Visserie & cabochons compatibles 2 roues",
      basePriceDh: 25,
      finishSurchargeDh: 0,
      active: true
    },
    {
      id: "plate-special-remorque",
      vehicleKind: "special",
      label: "Sp\xE9ciale \u2014 Remorque",
      sublabel: "Attelage / utilitaire l\xE9ger (\xE0 valider selon annexe)",
      basePriceDh: 99,
      finishSurchargeDh: 15,
      active: true
    },
    {
      id: "plate-special-w18",
      vehicleKind: "special",
      label: "Sp\xE9ciale \u2014 S\xE9rie W18 Garage",
      sublabel: "Circulation provisoire pro (v\xE9rification requise)",
      basePriceDh: 119,
      finishSurchargeDh: 20,
      active: true
    },
    {
      id: "plate-special-collection",
      vehicleKind: "special",
      label: "Sp\xE9ciale \u2014 Collection",
      sublabel: "S\xE9rie historique (validation manuelle requise)",
      basePriceDh: 129,
      finishSurchargeDh: 25,
      active: true
    }
  ],
  accessories: [
    {
      id: "support-carbone-79",
      sku: "CA-SUP-CARB-520",
      label: "Support anti-vibration finition carbone",
      costRefDh: 34,
      salePriceDh: 79,
      active: true
    },
    {
      id: "kit-rivets-29",
      sku: "OF-RIV-UNI-04",
      label: "Kit 4 rivets + caches noirs/blancs",
      costRefDh: 9,
      salePriceDh: 29,
      active: true
    },
    {
      id: "cadre-inox-119",
      sku: "TM-INOX-304-S",
      label: "Cadre acier inoxydable bross\xE9",
      costRefDh: 58,
      salePriceDh: 119,
      active: true
    },
    {
      id: "etui-cuir-cg-59",
      sku: "AMF-CG-EMR-59",
      label: "\xC9tui cuir pour Carte Grise & Assurance",
      costRefDh: 22,
      salePriceDh: 59,
      active: true
    },
    {
      id: "bundle-duo-pose",
      sku: "BK-BUNDLE-POSE",
      label: "Bundle Pose Compl\xE8te (Support + Rivets)",
      costRefDh: 40,
      salePriceDh: 95,
      active: true,
      isBundle: true,
      bundleItems: ["support-carbone-79", "kit-rivets-29"]
    }
  ],
  deliveryZones: [
    {
      id: "zone-oujda",
      label: "Oujda (locale)",
      citiesHint: "Oujda-Angad",
      keywords: ["oujda"],
      feeDh: 15,
      estimatedDelay: "24h ouvr\xE9es",
      active: true
    },
    {
      id: "zone-oriental",
      label: "R\xE9gion Oriental",
      citiesHint: "Berkane, Nador, Taourirt, Guercif, Jerada, Figuig",
      keywords: ["berkane", "nador", "taourirt", "guercif", "jerada", "figuig"],
      feeDh: 20,
      estimatedDelay: "24h ouvr\xE9es",
      active: true
    },
    {
      id: "zone-national",
      label: "Villes nationales",
      citiesHint: "Casablanca, Rabat, Marrakech, Tanger, F\xE8s, Agadir...",
      keywords: [],
      feeDh: 30,
      estimatedDelay: "24\u201348h ouvr\xE9es",
      active: true
    },
    {
      id: "zone-sud",
      label: "Provinces du Sud",
      citiesHint: "Guelmim, La\xE2youne, Dakhla, Smara, Boujdour",
      keywords: ["la\xE2youne", "laayoune", "dakhla", "guelmim", "tan-tan", "smara", "boujdour"],
      feeDh: 40,
      estimatedDelay: "48\u201372h ouvr\xE9es",
      active: true
    }
  ],
  b2bTiers: [
    { id: "tier-10", minUnits: 10, discountPct: 8, label: "Pack Atelier (10+ plaques)" },
    { id: "tier-50", minUnits: 50, discountPct: 15, label: "Flotte / Concession (50+ plaques)" }
  ],
  promoCodes: [
    {
      id: "promo-welcome",
      code: "BLAKTY5",
      discountPct: 5,
      effectiveFrom: "2026-01-01",
      effectiveTo: "2027-12-31",
      active: false,
      minSubtotalDh: 150
    }
  ],
  history: [
    {
      id: "PRC-INIT-01",
      timestamp: "2026-01-01T09:00:00.000Z",
      actor: "Syst\xE8me initial (r\xE9f\xE9rence d\xE9mo)",
      role: "admin",
      field: "basePriceDh",
      targetId: "plate-car-pair",
      targetLabel: "Paire Voiture (Avant + Arri\xE8re)",
      previousValue: "198 DH",
      newValue: "189 DH",
      effectiveFrom: "2026-01-01",
      effectiveTo: null
    }
  ]
};
function isDateWithinWindow(targetIsoDate, effectiveFrom, effectiveTo) {
  const day = targetIsoDate.slice(0, 10);
  if (effectiveFrom && day < effectiveFrom.slice(0, 10)) return false;
  if (effectiveTo && day > effectiveTo.slice(0, 10)) return false;
  return true;
}
function resolvePromoCode(pricing, rawCode, subtotalDh, evaluationDateIso) {
  if (!rawCode) return null;
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) return null;
  const found = pricing.promoCodes.find(
    (p) => p.active && p.code.trim().toUpperCase() === normalized && isDateWithinWindow(evaluationDateIso, p.effectiveFrom, p.effectiveTo) && (!p.minSubtotalDh || subtotalDh >= p.minSubtotalDh)
  );
  return found ?? null;
}
function resolveDeliveryZone(pricing, city) {
  const normalized = city.trim().toLowerCase();
  const specificMatch = pricing.deliveryZones.find(
    (z) => z.active && z.keywords.length > 0 && z.keywords.some((k) => normalized.includes(k))
  );
  if (specificMatch) return specificMatch;
  const fallback = pricing.deliveryZones.find((z) => z.active && z.id === "zone-national") ?? pricing.deliveryZones.find((z) => z.active && z.keywords.length === 0) ?? pricing.deliveryZones[0];
  return fallback;
}
function deterministicHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
function calculateAuthoritativePriceSnapshot(input) {
  const nowIso = input.evaluationDateIso ?? (/* @__PURE__ */ new Date()).toISOString();
  const { pricing } = input;
  if (!isDateWithinWindow(nowIso, pricing.effectiveFrom, pricing.effectiveTo)) {
    throw new Error(
      `La grille tarifaire active (du ${pricing.effectiveFrom}${pricing.effectiveTo ? ` au ${pricing.effectiveTo}` : ""}) n\u2019est pas applicable \xE0 la date du ${nowIso.slice(0, 10)}.`
    );
  }
  let plateId = "plate-car-front";
  if (input.plate.quantityMode === "moto" || input.plate.format === "moto") {
    plateId = "plate-moto";
  } else if (input.plate.format === "special") {
    plateId = `plate-special-${input.plate.specialKind}`;
  } else if (input.plate.quantityMode === "pair") {
    plateId = "plate-car-pair";
  } else if (input.plate.format === "car-rear") {
    plateId = "plate-car-rear";
  }
  const plateLine = pricing.plates.find((p) => p.id === plateId && p.active);
  if (!plateLine) {
    throw new Error(`Tarif plaque introuvable ou inactif (${plateId}).`);
  }
  const pairLine = pricing.plates.find((p) => p.id === "plate-car-pair" && p.active);
  const extraPairs = Math.max(0, Math.floor(input.plate.extraPairs ?? 0));
  const plateUnitPriceDh = Math.max(0, plateLine.basePriceDh);
  const finishSurchargeDh = Math.max(0, plateLine.finishSurchargeDh);
  const extraPairUnit = pairLine ? Math.max(0, pairLine.basePriceDh + pairLine.finishSurchargeDh) : plateUnitPriceDh * 2;
  const plateSubtotalDh = plateUnitPriceDh + finishSurchargeDh + extraPairs * extraPairUnit;
  const plateQuantity = (input.plate.quantityMode === "pair" ? 2 : 1) + extraPairs * 2;
  const accessoriesSubtotalDh = (input.accessoryIds ?? []).reduce((sum, id) => {
    const acc = pricing.accessories.find((a) => a.id === id && a.active);
    return acc ? sum + Math.max(0, acc.salePriceDh) : sum;
  }, 0);
  const subtotalBeforeDiscountDh = plateSubtotalDh + accessoriesSubtotalDh;
  const applicableTiers = [...pricing.b2bTiers].filter((t) => plateQuantity >= t.minUnits).sort((a, b) => b.minUnits - a.minUnits);
  const b2bDiscountPct = applicableTiers.length > 0 ? Math.max(0, applicableTiers[0].discountPct) : 0;
  const promoRule = resolvePromoCode(pricing, input.promoCode, subtotalBeforeDiscountDh, nowIso);
  const promoDiscountPct = promoRule ? Math.max(0, promoRule.discountPct) : 0;
  const b2bDiscountDh = Math.round(plateSubtotalDh * b2bDiscountPct / 100);
  const promoDiscountDh = Math.round((subtotalBeforeDiscountDh - b2bDiscountDh) * promoDiscountPct / 100);
  const discountTotalDh = Math.min(subtotalBeforeDiscountDh, b2bDiscountDh + promoDiscountDh);
  const zone = resolveDeliveryZone(pricing, input.city);
  const deliveryFeeDh = zone ? Math.max(0, zone.feeDh) : 0;
  const isOujda = input.city.trim().toLowerCase().includes("oujda");
  const installationApplied = Boolean(
    input.installationRequested && isOujda && pricing.installationOujdaActive
  );
  const installationFeeDh = installationApplied ? Math.max(0, pricing.installationOujdaFeeDh) : 0;
  const totalDh = Math.max(0, subtotalBeforeDiscountDh - discountTotalDh + deliveryFeeDh + installationFeeDh);
  const vatRatePct = Math.max(0, Math.min(30, input.vatRatePct));
  const vatIncludedDh = vatRatePct > 0 ? Math.round((totalDh - totalDh / (1 + vatRatePct / 100)) * 100) / 100 : 0;
  const hashPayload = JSON.stringify({
    v: pricing.version,
    ef: pricing.effectiveFrom,
    p: plateSubtotalDh,
    a: accessoriesSubtotalDh,
    d: discountTotalDh,
    dl: deliveryFeeDh,
    ins: installationFeeDh,
    tot: totalDh,
    at: nowIso
  });
  return Object.freeze({
    version: pricing.version,
    currency: "MAD",
    effectiveFrom: pricing.effectiveFrom,
    effectiveTo: pricing.effectiveTo,
    plateUnitPriceDh,
    plateQuantity,
    plateSubtotalDh,
    finishSurchargeDh,
    accessoriesSubtotalDh,
    subtotalBeforeDiscountDh,
    b2bDiscountPct,
    promoCodeApplied: promoRule ? promoRule.code : null,
    promoDiscountPct,
    discountTotalDh,
    deliveryZoneId: zone?.id ?? "unknown",
    deliveryZoneLabel: zone?.label ?? "\xC0 confirmer",
    deliveryDelay: zone?.estimatedDelay ?? "24\u201348h ouvr\xE9es",
    deliveryFeeDh,
    installationApplied,
    installationFeeDh,
    vatRatePct,
    vatIncludedDh,
    totalDh,
    lockedAt: nowIso,
    pricingSnapshotHash: deterministicHash(hashPayload)
  });
}
function exportPricingHistoryToCsv(history) {
  const esc = (v) => {
    const s = String(v ?? "");
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n\r;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const headers = [
    "ID",
    "Date modification",
    "Acteur",
    "R\xF4le",
    "Cible ID",
    "Libell\xE9",
    "Champ",
    "Ancienne valeur",
    "Nouvelle valeur",
    "Effet d\xE9but",
    "Effet fin"
  ];
  const rows = [headers.map(esc).join(";")];
  for (const h of history) {
    rows.push(
      [
        h.id,
        h.timestamp,
        h.actor,
        h.role,
        h.targetId,
        h.targetLabel,
        h.field,
        h.previousValue,
        h.newValue,
        h.effectiveFrom,
        h.effectiveTo ?? ""
      ].map(esc).join(";")
    );
  }
  return rows.join("\n");
}

// server/createApp.ts
function defaultPlatformSettings() {
  return {
    general: {
      tradeName: "BLAKTY",
      officialPhone: "+212 6 25 10 74 00",
      officialWhatsapp: "+212625107400",
      officialEmail: "contact@blakty.com",
      workshopAddress: "Oujda, R\xE9gion de l\u2019Oriental, Maroc (adresse compl\xE8te \xE0 confirmer)",
      timezone: "Africa/Casablanca",
      currency: "MAD",
      maintenanceMode: false,
      maintenanceMessage: "Plateforme en maintenance planifi\xE9e. Merci de r\xE9essayer prochainement."
    },
    billing: {
      codEnabled: true,
      codNote: "Paiement en esp\xE8ces \xE0 la livraison (aucun acompte carte requis).",
      bankTransferEnabled: true,
      bankTransferRib: "\xC0 renseigner avant ouverture commerciale",
      bankTransferBankName: "Banque marocaine partenaire (\xE0 confirmer)",
      onlineGatewayEnabled: false,
      onlineGatewayProvider: "none",
      ice: "\xC0 renseigner",
      taxIdIf: "\xC0 renseigner",
      rc: "\xC0 renseigner",
      vatRatePct: 20,
      invoiceFooter: "Montants exprim\xE9s en Dirhams marocains (MAD TTC). Facturation l\xE9gale d\xE9finitive \xE0 valider avant mise en production."
    },
    legal: {
      kycRetentionDays: 0,
      autoArchiveAfterDelivery: true,
      cgvSummary: "Toute commande de plaque sur-mesure requiert la v\xE9rification des informations de la carte grise avant fabrication. Les commandes valid\xE9es conservent un tarif fig\xE9.",
      privacySummary: "Les justificatifs d\xE9pos\xE9s sont destin\xE9s exclusivement au contr\xF4le d\u2019immatriculation (Loi n\xB0 09-08). Aucune exposition publique ; purge planifi\xE9e selon la dur\xE9e de r\xE9tention.",
      nonAffiliationWarning: COMPLIANCE_NON_AFFILIATION_NOTICE,
      cndpReference: "Dossiers CNDP (F211 / F112 / F118) \xE0 d\xE9poser avant mise en service commerciale."
    },
    integrations: {
      notificationsWebhookUrl: "",
      notificationsWebhookActive: false,
      dropshippingWebhookUrl: "",
      dropshippingWebhookActive: false,
      whatsappOfficialNumber: "+212625107400",
      whatsappAutoSendWired: false
    },
    updatedAt: "2026-01-01T09:00:00.000Z",
    updatedBy: "Syst\xE8me initial"
  };
}
function seedOrders(pricing, settings) {
  const mkSnap = (plate, accessoryIds, city, isB2b, at) => calculateAuthoritativePriceSnapshot({
    pricing,
    vatRatePct: settings.billing.vatRatePct,
    plate,
    accessoryIds,
    city,
    isB2b,
    evaluationDateIso: at
  });
  const o1Plate = {
    format: "car-front",
    specialKind: "remorque",
    number: "48120",
    arabicLetter: "\u0623",
    prefectureCode: 48,
    quantityMode: "pair",
    extraPairs: 0,
    internationalBand: true
  };
  const o2Plate = {
    format: "moto",
    specialKind: "remorque",
    number: "11204",
    arabicLetter: "\u0628",
    prefectureCode: 6,
    quantityMode: "moto",
    extraPairs: 0,
    internationalBand: false
  };
  const o3Plate = {
    format: "car-front",
    specialKind: "remorque",
    number: "22091",
    arabicLetter: "\u0623",
    prefectureCode: 1,
    quantityMode: "pair",
    extraPairs: 5,
    internationalBand: true
  };
  return [
    {
      id: "BK-2026-9018",
      createdAt: "2026-12-27T10:15:00.000Z",
      updatedAt: "2026-12-27T10:20:00.000Z",
      status: "kyc_pending",
      statusHistory: [
        buildTransitionEntry(null, "submitted", "Client web (d\xE9mo)", "customer", "Commande soumise depuis le configurateur", "2026-12-27T10:15:00.000Z"),
        buildTransitionEntry("submitted", "kyc_pending", "Syst\xE8me", "system", "Carte grise en attente de contr\xF4le humain", "2026-12-27T10:20:00.000Z")
      ],
      isB2b: false,
      customer: {
        fullName: "Dossier D\xE9mo \u2014 Oujda",
        phone: "+212600000101",
        city: "Oujda",
        address: "Quartier d\xE9mo, Oujda (donn\xE9e illustrative)"
      },
      plate: o1Plate,
      accessoryIds: ["kit-rivets-29"],
      paymentMethod: "cod",
      carrier: "AMANA",
      parcelNumber: "EN-ATTENTE",
      kycRequired: true,
      kycDocument: {
        id: "kyc-demo-9018",
        originalName: "specimen-carte-grise-demo.png",
        mimeType: "image/png",
        sizeBytes: 1280,
        storageKey: "specimen-demo-missing",
        status: "uploaded",
        uploadedAt: "2026-12-27T10:16:00.000Z",
        reviewedBy: null,
        reviewedAt: null,
        rejectionReason: null,
        deletedAt: null
      },
      priceSnapshot: mkSnap(o1Plate, ["kit-rivets-29"], "Oujda", false, "2026-12-27T10:15:00.000Z"),
      notes: "Dossier de d\xE9monstration \u2014 aucun document r\xE9el archiv\xE9."
    },
    {
      id: "BK-2026-8841",
      createdAt: "2026-12-26T14:30:00.000Z",
      updatedAt: "2026-12-27T08:45:00.000Z",
      status: "in_production",
      statusHistory: [
        buildTransitionEntry(null, "submitted", "Client web (d\xE9mo)", "customer", void 0, "2026-12-26T14:30:00.000Z"),
        buildTransitionEntry("submitted", "kyc_pending", "Syst\xE8me", "system", void 0, "2026-12-26T14:31:00.000Z"),
        buildTransitionEntry("kyc_pending", "kyc_verified", "Op\xE9rateur d\xE9mo", "operator_kyc", "Donn\xE9es v\xE9rifi\xE9es sur sp\xE9cimen d\xE9mo", "2026-12-26T15:10:00.000Z"),
        buildTransitionEntry("kyc_verified", "in_production", "Atelier d\xE9mo", "operator_kyc", "Gravure plaque moto lanc\xE9e", "2026-12-27T08:45:00.000Z")
      ],
      isB2b: false,
      customer: {
        fullName: "Dossier D\xE9mo \u2014 Casablanca",
        phone: "+212600000202",
        city: "Casablanca",
        address: "Ma\xE2rif (donn\xE9e illustrative)"
      },
      plate: o2Plate,
      accessoryIds: [],
      paymentMethod: "cod",
      carrier: "Cathedis (Cat)",
      parcelNumber: "EN-ATTENTE",
      kycRequired: true,
      kycDocument: {
        id: "kyc-demo-8841",
        originalName: "specimen-moto-demo.pdf",
        mimeType: "application/pdf",
        sizeBytes: 2048,
        storageKey: "specimen-demo-missing",
        status: "verified",
        uploadedAt: "2026-12-26T14:30:00.000Z",
        reviewedBy: "Op\xE9rateur d\xE9mo",
        reviewedAt: "2026-12-26T15:10:00.000Z",
        rejectionReason: null,
        deletedAt: null
      },
      priceSnapshot: mkSnap(o2Plate, [], "Casablanca", false, "2026-12-26T14:30:00.000Z")
    },
    {
      id: "BK-2026-8492",
      createdAt: "2026-12-24T09:10:00.000Z",
      updatedAt: "2026-12-25T16:40:00.000Z",
      status: "shipped",
      statusHistory: [
        buildTransitionEntry(null, "submitted", "Client Pro (d\xE9mo)", "customer", "Demande flotte B2B 12 plaques", "2026-12-24T09:10:00.000Z"),
        buildTransitionEntry("submitted", "kyc_pending", "Syst\xE8me", "system", void 0, "2026-12-24T09:12:00.000Z"),
        buildTransitionEntry("kyc_pending", "kyc_verified", "Admin d\xE9mo", "admin", "Contr\xF4le lot valid\xE9", "2026-12-24T11:00:00.000Z"),
        buildTransitionEntry("kyc_verified", "in_production", "Atelier d\xE9mo", "operator_kyc", void 0, "2026-12-24T13:00:00.000Z"),
        buildTransitionEntry("in_production", "ready", "Atelier d\xE9mo", "operator_kyc", void 0, "2026-12-25T12:00:00.000Z"),
        buildTransitionEntry("ready", "shipped", "Admin d\xE9mo", "admin", "Colis remis \xE0 Cathedis", "2026-12-25T16:40:00.000Z")
      ],
      isB2b: true,
      customer: {
        fullName: "Flotte B2B D\xE9mo \u2014 Rabat",
        phone: "+212600000303",
        city: "Rabat",
        address: "Agdal (donn\xE9e illustrative)"
      },
      plate: o3Plate,
      accessoryIds: ["support-carbone-79"],
      paymentMethod: "transfer",
      carrier: "Cathedis (Cat)",
      parcelNumber: "CAT-MA-84920",
      kycRequired: true,
      kycDocument: {
        id: "kyc-demo-8492",
        originalName: "specimen-flotte-b2b.pdf",
        mimeType: "application/pdf",
        sizeBytes: 4096,
        storageKey: "specimen-demo-missing",
        status: "verified",
        uploadedAt: "2026-12-24T09:10:00.000Z",
        reviewedBy: "Admin d\xE9mo",
        reviewedAt: "2026-12-24T11:00:00.000Z",
        rejectionReason: null,
        deletedAt: null
      },
      priceSnapshot: mkSnap(o3Plate, ["support-carbone-79"], "Rabat", true, "2026-12-24T09:10:00.000Z")
    }
  ];
}
function hashPasswordScrypt(password, salt) {
  const realSalt = salt ?? crypto4.randomBytes(16).toString("hex");
  const derived = crypto4.scryptSync(password, realSalt, 64).toString("hex");
  return { salt: realSalt, hash: derived };
}
function safeEqualHex(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto4.timingSafeEqual(bufA, bufB);
}
function isUploadRoute(method, reqPath) {
  if (method !== "POST") return false;
  if (reqPath === "/api/orders") return true;
  if (reqPath === "/api/carte-grise/dossiers") return true;
  if (/^\/api\/carte-grise\/dossiers\/[^/]+\/replace$/.test(reqPath)) return true;
  if (/^\/api\/admin\/orders\/[^/]+\/kyc\/upload$/.test(reqPath)) return true;
  if (reqPath === "/api/network/orders") return true;
  if (reqPath === "/api/network/partners/register") return true;
  return false;
}
function createBlaktyApp(options = {}) {
  const isProd = process.env.NODE_ENV === "production";
  const dataDir = path3.resolve(options.dataDir ?? path3.join(process.cwd(), ".blakty-data"));
  const vaultDir = path3.resolve(dataDir, "kyc-vault");
  const storePath = path3.resolve(dataDir, "store.json");
  const allowDisk = !options.allowInMemoryOnly;
  const rawSessionSecret = (options.sessionSecret ?? process.env.SESSION_SECRET ?? "").trim();
  if (isProd && !rawSessionSecret) {
    throw new Error(
      "FATAL: SESSION_SECRET est obligatoire lorsque NODE_ENV=production. D\xE9finissez cette variable dans votre gestionnaire de secrets."
    );
  }
  const sessionSecret = rawSessionSecret || crypto4.randomBytes(32).toString("hex");
  const jwtService = new JwtTokenService(sessionSecret);
  const retentionCfg = options.retentionKycDays !== void 0 ? { days: options.retentionKycDays, source: "env", legalStatus: "TODO_LEGAL" } : resolveRetentionKycDays();
  if (retentionCfg.source === "todo_legal_dev_unset") {
    logger.warn("RETENTION_KYC_DAYS non d\xE9fini (TODO_LEGAL) \u2014 requis en production.");
  }
  const effectiveRetentionDays = retentionCfg.days;
  const envPasscode = options.adminPasscode ?? process.env.ADMIN_PASSCODE ?? "";
  const envPasscodeHashed = envPasscode.trim() ? hashSecretScrypt(envPasscode) : null;
  const allowPilotDemoAuth = options.allowPilotDemoAuth ?? (process.env.ENABLE_PILOT_DEMO_AUTH === "true" && !isProd);
  const enableBootstrap = options.enableBootstrap ?? (!isProd || process.env.ENABLE_BOOTSTRAP === "true");
  if (allowDisk) {
    fs3.mkdirSync(vaultDir, { recursive: true });
  }
  function createInitialStore() {
    const pricing = structuredClone(DEFAULT_EXTENDED_PRICING);
    const settings = defaultPlatformSettings();
    settings.legal.kycRetentionDays = effectiveRetentionDays;
    const initialAccounts = [
      {
        id: "acc-admin-primary",
        email: "admin@blakty.com",
        displayName: "Administrateur Principal",
        role: "admin",
        active: true,
        createdAt: "2026-01-01T09:00:00.000Z",
        lastLoginAt: null
      },
      {
        id: "acc-op-kyc",
        email: "kyc@blakty.com",
        displayName: "Op\xE9rateur KYC / Atelier",
        role: "operator_kyc",
        active: true,
        createdAt: "2026-01-01T09:00:00.000Z",
        lastLoginAt: null
      },
      {
        id: "acc-readonly",
        email: "audit@blakty.com",
        displayName: "Lecture seule (Audit)",
        role: "readonly",
        active: true,
        createdAt: "2026-01-01T09:00:00.000Z",
        lastLoginAt: null
      }
    ];
    return {
      initialized: false,
      pricing,
      settings,
      accounts: initialAccounts,
      credentials: [],
      orders: seedOrders(pricing, settings),
      auditLogs: [
        {
          id: "AUD-INIT-01",
          timestamp: "2026-01-01T09:00:00.000Z",
          actor: "Syst\xE8me BLAKTY",
          role: "system",
          category: "settings",
          action: "Initialisation store local",
          target: "server",
          details: "Donn\xE9es de d\xE9monstration charg\xE9es (aucun compte carte en ligne ni webhook externe actif).",
          severity: "info"
        }
      ]
    };
  }
  let store = createInitialStore();
  if (allowDisk && fs3.existsSync(storePath)) {
    try {
      const parsed = JSON.parse(fs3.readFileSync(storePath, "utf8"));
      if (parsed && parsed.pricing && parsed.settings && Array.isArray(parsed.orders)) {
        store = {
          ...store,
          ...parsed,
          accounts: Array.isArray(parsed.accounts) ? parsed.accounts : store.accounts,
          credentials: Array.isArray(parsed.credentials) ? parsed.credentials : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : store.auditLogs
        };
      }
    } catch {
    }
  }
  function persistStore() {
    if (!allowDisk) return;
    fs3.writeFileSync(storePath, JSON.stringify(store, null, 2), "utf8");
  }
  function recordAudit(entry) {
    const item = {
      id: `AUD-${crypto4.randomBytes(4).toString("hex").toUpperCase()}`,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      ...entry
    };
    store.auditLogs.unshift(item);
    store.auditLogs = store.auditLogs.slice(0, 300);
    persistStore();
    return item;
  }
  async function signToken(payload) {
    return jwtService.sign(payload);
  }
  async function verifyToken(token) {
    return jwtService.verify(token);
  }
  function resolveVaultPath(storageKey) {
    if (!storageKey || storageKey.includes("..") || !/^[a-zA-Z0-9._-]+$/.test(storageKey)) {
      return null;
    }
    const resolved = path3.resolve(vaultDir, storageKey);
    if (!resolved.startsWith(vaultDir + path3.sep)) return null;
    return resolved;
  }
  async function requireAuth(req, res, next) {
    const header = req.headers.authorization ?? "";
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: "Authentification requise." });
      return;
    }
    const payload = await verifyToken(match[1]);
    if (!payload) {
      res.status(401).json({ error: "Session invalide ou expir\xE9e." });
      return;
    }
    const account = store.accounts.find((a) => a.id === payload.sub);
    if (!account || !account.active) {
      res.status(403).json({ error: "Compte d\xE9sactiv\xE9 ou r\xE9voqu\xE9." });
      return;
    }
    req.session = { ...payload, role: account.role, displayName: account.displayName };
    next();
  }
  function requireRoles(roles) {
    return (req, res, next) => {
      if (!req.session) {
        res.status(401).json({ error: "Authentification requise." });
        return;
      }
      if (!roles.includes(req.session.role)) {
        res.status(403).json({
          error: `Permission insuffisante (r\xF4le actuel : ${req.session.role}).`
        });
        return;
      }
      next();
    };
  }
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  mountOpenApiDocs(app, !isProd);
  app.use((req, res, next) => {
    const inboundId = typeof req.headers["x-request-id"] === "string" ? req.headers["x-request-id"].trim() : "";
    const reqId = inboundId && /^[a-zA-Z0-9._-]{4,64}$/.test(inboundId) ? inboundId : crypto4.randomUUID();
    req.requestId = reqId;
    res.setHeader("X-Request-Id", reqId);
    const start = Date.now();
    res.on("finish", () => {
      if (req.path === "/livez" || req.path === "/readyz") return;
      const isStaticOrDevModule = req.path.startsWith("/src/") || req.path.startsWith("/node_modules/") || req.path.startsWith("/@vite/") || req.path.startsWith("/@fs/") || req.path.startsWith("/@id/") || req.path.startsWith("/assets/");
      if (isStaticOrDevModule && res.statusCode < 400) return;
      logger.info({
        requestId: reqId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start
      }, "http_request");
    });
    next();
  });
  app.use(
    helmet({
      frameguard: false,
      hsts: isProd ? { maxAge: 15552e3, includeSubDomains: true } : false,
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          "default-src": ["'self'"],
          "script-src": ["'self'", "'unsafe-inline'", "https://maps.googleapis.com", "https://maps.gstatic.com"],
          "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          "font-src": ["'self'", "https://fonts.gstatic.com", "data:"],
          "img-src": ["'self'", "data:", "blob:", "https://maps.googleapis.com", "https://maps.gstatic.com", "https://*.googleusercontent.com"],
          "connect-src": ["'self'", "https://maps.googleapis.com", "https://maps.gstatic.com", "https://places.googleapis.com"],
          "frame-ancestors": ["*"]
        }
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );
  const corsOrigins = (process.env.CORS_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  app.use(
    cors({
      origin: corsOrigins.length > 0 ? corsOrigins : false,
      credentials: false,
      allowedHeaders: ["Content-Type", "Authorization", "X-Dossier-Token", "Idempotency-Key", "X-Request-Id"]
    })
  );
  const defaultJsonParser = express.json({ limit: "100kb" });
  const uploadJsonParser = express.json({ limit: "15mb" });
  app.use((req, res, next) => {
    if (isUploadRoute(req.method, req.path)) {
      uploadJsonParser(req, res, next);
      return;
    }
    defaultJsonParser(req, res, next);
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1e3,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Trop de tentatives de connexion. R\xE9essayez dans 15 minutes." }
  });
  const createOrderLimiter = rateLimit({
    windowMs: 60 * 60 * 1e3,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Limite de cr\xE9ation de commandes atteinte. R\xE9essayez plus tard." }
  });
  const discoverLimiter = rateLimit({
    windowMs: 60 * 60 * 1e3,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Limite de recherche d\u2019ateliers atteinte. R\xE9essayez plus tard." }
  });
  const publicApiLimiter = rateLimit({
    windowMs: 60 * 1e3,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Trop de requ\xEAtes. Merci de patienter." }
  });
  app.use("/api/auth", authLimiter);
  app.use("/api/network/auth", authLimiter);
  app.post("/api/orders", createOrderLimiter);
  app.get("/api/network/workshops/discover", discoverLimiter);
  app.use("/api", publicApiLimiter);
  app.get("/livez", (_req, res) => {
    res.status(200).json({ ok: true, status: "live", service: "blakty-api" });
  });
  app.get("/readyz", (_req, res) => {
    const storeReady = Boolean(store && store.pricing && Array.isArray(store.orders));
    if (!storeReady) {
      res.status(503).json({ ok: false, status: "not_ready" });
      return;
    }
    res.status(200).json({ ok: true, status: "ready", service: "blakty-api" });
  });
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "blakty-api" });
  });
  app.get("/api/pricing/public", (_req, res) => {
    res.json({
      version: store.pricing.version,
      currency: store.pricing.currency,
      effectiveFrom: store.pricing.effectiveFrom,
      effectiveTo: store.pricing.effectiveTo,
      plates: store.pricing.plates.filter((p) => p.active),
      accessories: store.pricing.accessories.filter((a) => a.active).map(({ costRefDh: _hidden, ...rest }) => rest),
      deliveryZones: store.pricing.deliveryZones.filter((z) => z.active),
      b2bTiers: store.pricing.b2bTiers,
      installationOujdaFeeDh: store.pricing.installationOujdaFeeDh,
      installationOujdaActive: store.pricing.installationOujdaActive
    });
  });
  app.post("/api/pricing/quote", (req, res) => {
    try {
      const body = req.body ?? {};
      const snapshot = calculateAuthoritativePriceSnapshot({
        pricing: store.pricing,
        vatRatePct: store.settings.billing.vatRatePct,
        plate: {
          format: body.plate?.format ?? "car-front",
          specialKind: body.plate?.specialKind ?? "remorque",
          quantityMode: body.plate?.quantityMode ?? "pair",
          extraPairs: Number(body.plate?.extraPairs ?? 0)
        },
        accessoryIds: Array.isArray(body.accessoryIds) ? body.accessoryIds.filter((x) => typeof x === "string") : [],
        city: typeof body.city === "string" ? body.city : "Casablanca",
        isB2b: Boolean(body.isB2b),
        promoCode: typeof body.promoCode === "string" ? body.promoCode : void 0,
        installationRequested: Boolean(body.installationRequested)
      });
      res.json({ snapshot });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Calcul tarifaire invalide." });
    }
  });
  app.post("/api/orders", (req, res) => {
    try {
      const body = req.body ?? {};
      const customer = body.customer ?? {};
      if (!customer.fullName || !customer.phone || !customer.city) {
        res.status(400).json({ error: "Nom, t\xE9l\xE9phone et ville sont requis." });
        return;
      }
      const plate = body.plate ?? {};
      const plateFormat = plate.format ?? "car-front";
      const plateSpecialKind = plate.specialKind ?? "remorque";
      const plateQuantityMode = plate.quantityMode ?? "pair";
      const plateNumber = String(plate.number ?? "").replace(/\D/g, "").slice(0, 5);
      const plateCompliance = evaluatePlateCompliance({
        format: plateFormat,
        specialKind: plateSpecialKind,
        quantityMode: plateQuantityMode,
        number: plateNumber,
        letterVerificationStatus: "verified",
        prefectureVerificationStatus: "verified"
      });
      if (!plateCompliance.validForDraft) {
        res.status(400).json({
          error: plateCompliance.errors[0] || "Configuration de plaque non conforme ou bloqu\xE9e."
        });
        return;
      }
      const accessoryIds = Array.isArray(body.accessoryIds) ? body.accessoryIds.filter((x) => typeof x === "string") : [];
      const snapshot = calculateAuthoritativePriceSnapshot({
        pricing: store.pricing,
        vatRatePct: store.settings.billing.vatRatePct,
        plate: {
          format: plate.format ?? "car-front",
          specialKind: plate.specialKind ?? "remorque",
          quantityMode: plate.quantityMode ?? "pair",
          extraPairs: Number(plate.extraPairs ?? 0)
        },
        accessoryIds,
        city: String(customer.city),
        isB2b: Boolean(body.isB2b),
        promoCode: typeof body.promoCode === "string" ? body.promoCode : void 0,
        installationRequested: Boolean(body.installationRequested)
      });
      const nowIso = (/* @__PURE__ */ new Date()).toISOString();
      const orderId = generateOrderId(store.orders.map((o) => o.id));
      const kycRequired = computeServerKycRequired({
        format: plate.format,
        specialKind: plate.specialKind
      });
      let kycDoc = null;
      if (body.kycFileBase64 && body.kycMimeType && body.kycFileName) {
        const mime = String(body.kycMimeType);
        if (!ALLOWED_KYC_MIME_TYPES.includes(mime)) {
          res.status(400).json({ error: "Format de fichier non autoris\xE9 (JPG, PNG ou PDF uniquement)." });
          return;
        }
        const bytes = Buffer.from(String(body.kycFileBase64), "base64");
        if (bytes.length === 0 || bytes.length > MAX_KYC_BYTES) {
          res.status(400).json({ error: "Taille de fichier invalide (max 10 Mo)." });
          return;
        }
        if (!verifyMagicBytes(bytes, mime)) {
          res.status(400).json({ error: "Contenu du fichier incompatible avec le type MIME d\xE9clar\xE9." });
          return;
        }
        const ext = mime === "application/pdf" ? "pdf" : mime === "image/png" ? "png" : "jpg";
        const storageKey = `${orderId}-${crypto4.randomBytes(8).toString("hex")}.${ext}`;
        const dest = resolveVaultPath(storageKey);
        if (allowDisk && dest) {
          fs3.writeFileSync(dest, bytes);
        }
        kycDoc = {
          id: `kyc-${crypto4.randomBytes(6).toString("hex")}`,
          originalName: path3.basename(String(body.kycFileName)).slice(0, 120),
          mimeType: mime,
          sizeBytes: bytes.length,
          storageKey,
          status: "uploaded",
          uploadedAt: nowIso,
          reviewedBy: null,
          reviewedAt: null,
          rejectionReason: null,
          deletedAt: null
        };
      }
      const initialStatus = kycRequired ? "kyc_pending" : "submitted";
      const newOrder = {
        id: orderId,
        createdAt: nowIso,
        updatedAt: nowIso,
        status: initialStatus,
        statusHistory: [
          buildTransitionEntry(null, "submitted", String(customer.fullName), "customer", "Commande cr\xE9\xE9e (tarif fig\xE9 serveur)", nowIso),
          ...kycRequired ? [buildTransitionEntry("submitted", "kyc_pending", "Syst\xE8me", "system", "Contr\xF4le KYC requis avant fabrication", nowIso)] : []
        ],
        isB2b: Boolean(body.isB2b),
        customer: {
          fullName: String(customer.fullName).slice(0, 120),
          phone: String(customer.phone).slice(0, 32),
          city: String(customer.city).slice(0, 80),
          address: String(customer.address ?? "").slice(0, 200)
        },
        plate: {
          format: plate.format ?? "car-front",
          specialKind: plate.specialKind ?? "remorque",
          number: String(plate.number ?? "").replace(/\D/g, "").slice(0, 5),
          arabicLetter: String(plate.arabicLetter ?? "\u0623").slice(0, 4),
          prefectureCode: Number(plate.prefectureCode ?? 48),
          quantityMode: plate.quantityMode ?? "pair",
          extraPairs: Number(plate.extraPairs ?? 0),
          internationalBand: Boolean(plate.internationalBand)
        },
        accessoryIds,
        paymentMethod: body.paymentMethod === "transfer" ? "transfer" : "cod",
        carrier: "AMANA",
        parcelNumber: "EN-ATTENTE",
        kycRequired,
        kycDocument: kycDoc,
        priceSnapshot: snapshot
      };
      store.orders.unshift(newOrder);
      recordAudit({
        actor: newOrder.customer.fullName,
        role: "customer",
        category: "orders",
        action: "Cr\xE9ation commande (snapshot verrouill\xE9)",
        target: newOrder.id,
        details: `Total serveur fig\xE9 : ${snapshot.totalDh} DH TTC (version tarif v${snapshot.version}, hash ${snapshot.pricingSnapshotHash}).`,
        severity: "success"
      });
      res.status(201).json({ order: newOrder });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Erreur cr\xE9ation commande." });
    }
  });
  app.get("/api/auth/status", (_req, res) => {
    const hasEnvPasscode = Boolean(envPasscodeHashed);
    const hasStoredAdmin = store.credentials.length > 0;
    res.json({
      setupRequired: !hasEnvPasscode && !hasStoredAdmin && enableBootstrap,
      envConfigured: hasEnvPasscode
    });
  });
  app.post("/api/auth/setup", async (req, res) => {
    if (isProd && (!enableBootstrap || envPasscodeHashed)) {
      res.status(410).json({ error: "Route de bootstrap d\xE9sactiv\xE9e en production." });
      return;
    }
    if (envPasscodeHashed || store.credentials.length > 0) {
      res.status(403).json({ error: "Configuration initiale d\xE9j\xE0 verrouill\xE9e." });
      return;
    }
    const email = String(req.body?.email ?? "admin@blakty.com").trim().toLowerCase();
    const password = String(req.body?.password ?? "");
    if (password.length < 8) {
      res.status(400).json({ error: "Le mot de passe initial doit comporter au moins 8 caract\xE8res." });
      return;
    }
    const primary = store.accounts.find((a) => a.role === "admin") ?? store.accounts[0];
    primary.email = email || primary.email;
    primary.lastLoginAt = (/* @__PURE__ */ new Date()).toISOString();
    const { salt, hash } = hashPasswordScrypt(password);
    store.credentials.push({
      accountId: primary.id,
      email: primary.email,
      salt,
      passwordHash: hash
    });
    store.initialized = true;
    const token = await signToken({
      sub: primary.id,
      email: primary.email,
      displayName: primary.displayName,
      role: primary.role,
      exp: Date.now() + 8 * 60 * 60 * 1e3
    });
    recordAudit({
      actor: primary.displayName,
      role: primary.role,
      category: "auth",
      action: "Initialisation compte Administrateur",
      target: primary.email,
      details: "Mot de passe administrateur configur\xE9 (hash scrypt serveur). Route de bootstrap verrouill\xE9e.",
      severity: "success"
    });
    res.status(201).json({
      token,
      user: {
        id: primary.id,
        email: primary.email,
        displayName: primary.displayName,
        role: primary.role
      }
    });
  });
  app.post("/api/auth/login", async (req, res) => {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");
    if (!email || !password) {
      res.status(400).json({ error: "E-mail et mot de passe requis." });
      return;
    }
    if (envPasscodeHashed) {
      const ok = verifySecretScrypt(password, envPasscodeHashed.salt, envPasscodeHashed.hash);
      if (!ok) {
        res.status(401).json({ error: "Identifiants invalides." });
        return;
      }
      const account2 = store.accounts.find((a) => a.active && a.email.toLowerCase() === email);
      if (!account2) {
        res.status(401).json({ error: "Identifiants invalides." });
        return;
      }
      account2.lastLoginAt = (/* @__PURE__ */ new Date()).toISOString();
      persistStore();
      const token2 = await signToken({
        sub: account2.id,
        email: account2.email,
        displayName: account2.displayName,
        role: account2.role,
        exp: Date.now() + 8 * 60 * 60 * 1e3
      });
      recordAudit({
        actor: account2.displayName,
        role: account2.role,
        category: "auth",
        action: "Connexion Back-Office",
        target: account2.email,
        details: `Session Bearer ouverte (r\xF4le ${account2.role}).`,
        severity: "info"
      });
      res.json({
        token: token2,
        user: {
          id: account2.id,
          email: account2.email,
          displayName: account2.displayName,
          role: account2.role
        }
      });
      return;
    }
    const cred = store.credentials.find((c) => c.email.toLowerCase() === email);
    if (!cred) {
      res.status(401).json({ error: "Identifiants invalides." });
      return;
    }
    const { hash } = hashPasswordScrypt(password, cred.salt);
    if (!safeEqualHex(hash, cred.passwordHash)) {
      res.status(401).json({ error: "Identifiants invalides." });
      return;
    }
    const account = store.accounts.find((a) => a.id === cred.accountId);
    if (!account || !account.active) {
      res.status(403).json({ error: "Compte d\xE9sactiv\xE9 ou r\xE9voqu\xE9." });
      return;
    }
    account.lastLoginAt = (/* @__PURE__ */ new Date()).toISOString();
    persistStore();
    const token = await signToken({
      sub: account.id,
      email: account.email,
      displayName: account.displayName,
      role: account.role,
      exp: Date.now() + 8 * 60 * 60 * 1e3
    });
    recordAudit({
      actor: account.displayName,
      role: account.role,
      category: "auth",
      action: "Connexion Back-Office",
      target: account.email,
      details: `Session Bearer ouverte (r\xF4le ${account.role}).`,
      severity: "info"
    });
    res.json({
      token,
      user: {
        id: account.id,
        email: account.email,
        displayName: account.displayName,
        role: account.role
      }
    });
  });
  app.post("/api/auth/logout", requireAuth, (req, res) => {
    if (req.session?.jti) {
      const expMs = req.session.exp > 1e12 ? req.session.exp : req.session.exp * 1e3;
      jwtService.revoke(req.session.jti, expMs);
    }
    res.json({ ok: true });
  });
  app.get("/api/auth/me", requireAuth, (req, res) => {
    res.json({ user: req.session });
  });
  app.get("/api/admin/pricing", requireAuth, (_req, res) => {
    res.json({ pricing: store.pricing });
  });
  app.put("/api/admin/pricing", requireAuth, requireRoles(["admin"]), (req, res) => {
    const incoming = req.body?.pricing;
    if (!incoming || !Array.isArray(incoming.plates) || !Array.isArray(incoming.accessories) || !Array.isArray(incoming.deliveryZones)) {
      res.status(400).json({ error: "Structure tarifaire invalide." });
      return;
    }
    const prev = store.pricing;
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const effFrom = typeof incoming.effectiveFrom === "string" && incoming.effectiveFrom.trim() ? incoming.effectiveFrom.slice(0, 10) : prev.effectiveFrom;
    const effTo = incoming.effectiveTo ? String(incoming.effectiveTo).slice(0, 10) : null;
    if (effTo && effTo < effFrom) {
      res.status(400).json({ error: "La date de fin d\u2019effet doit \xEAtre post\xE9rieure \xE0 la date de d\xE9but." });
      return;
    }
    const newHistory = [];
    const actor = req.session.displayName;
    const role = req.session.role;
    const cleanPlates = incoming.plates.map((p) => {
      const sanitized = {
        ...p,
        basePriceDh: Math.max(0, Number(p.basePriceDh) || 0),
        finishSurchargeDh: Math.max(0, Number(p.finishSurchargeDh) || 0),
        active: Boolean(p.active)
      };
      const old = prev.plates.find((x) => x.id === p.id);
      if (old && (old.basePriceDh !== sanitized.basePriceDh || old.finishSurchargeDh !== sanitized.finishSurchargeDh || old.active !== sanitized.active)) {
        newHistory.push({
          id: `PRC-${crypto4.randomBytes(3).toString("hex").toUpperCase()}`,
          timestamp: nowIso,
          actor,
          role,
          field: old.active !== sanitized.active ? "active" : "price",
          targetId: sanitized.id,
          targetLabel: sanitized.label,
          previousValue: `${old.basePriceDh}+${old.finishSurchargeDh} DH (${old.active ? "actif" : "inactif"})`,
          newValue: `${sanitized.basePriceDh}+${sanitized.finishSurchargeDh} DH (${sanitized.active ? "actif" : "inactif"})`,
          effectiveFrom: effFrom,
          effectiveTo: effTo
        });
      }
      return sanitized;
    });
    const cleanAccessories = incoming.accessories.map((a) => {
      const sanitized = {
        ...a,
        costRefDh: Math.max(0, Number(a.costRefDh) || 0),
        salePriceDh: Math.max(0, Number(a.salePriceDh) || 0),
        active: Boolean(a.active)
      };
      const old = prev.accessories.find((x) => x.id === a.id);
      if (old && (old.salePriceDh !== sanitized.salePriceDh || old.costRefDh !== sanitized.costRefDh || old.active !== sanitized.active)) {
        newHistory.push({
          id: `PRC-${crypto4.randomBytes(3).toString("hex").toUpperCase()}`,
          timestamp: nowIso,
          actor,
          role,
          field: "accessory",
          targetId: sanitized.id,
          targetLabel: sanitized.label,
          previousValue: `Achat ${old.costRefDh} / Vente ${old.salePriceDh} DH`,
          newValue: `Achat ${sanitized.costRefDh} / Vente ${sanitized.salePriceDh} DH`,
          effectiveFrom: effFrom,
          effectiveTo: effTo
        });
      }
      return sanitized;
    });
    const cleanZones = incoming.deliveryZones.map((z) => {
      const sanitized = {
        ...z,
        feeDh: Math.max(0, Number(z.feeDh) || 0),
        active: Boolean(z.active)
      };
      const old = prev.deliveryZones.find((x) => x.id === z.id);
      if (old && (old.feeDh !== sanitized.feeDh || old.active !== sanitized.active)) {
        newHistory.push({
          id: `PRC-${crypto4.randomBytes(3).toString("hex").toUpperCase()}`,
          timestamp: nowIso,
          actor,
          role,
          field: "deliveryZone",
          targetId: sanitized.id,
          targetLabel: sanitized.label,
          previousValue: `${old.feeDh} DH (${old.active ? "active" : "inactive"})`,
          newValue: `${sanitized.feeDh} DH (${sanitized.active ? "active" : "inactive"})`,
          effectiveFrom: effFrom,
          effectiveTo: effTo
        });
      }
      return sanitized;
    });
    const cleanTiers = Array.isArray(incoming.b2bTiers) ? incoming.b2bTiers.map((t) => ({
      id: String(t.id),
      minUnits: Math.max(1, Number(t.minUnits) || 1),
      discountPct: Math.max(0, Math.min(60, Number(t.discountPct) || 0)),
      label: String(t.label ?? "")
    })) : prev.b2bTiers;
    const cleanPromos = Array.isArray(incoming.promoCodes) ? incoming.promoCodes.map((p) => ({
      id: String(p.id),
      code: String(p.code ?? "").trim().toUpperCase(),
      discountPct: Math.max(0, Math.min(50, Number(p.discountPct) || 0)),
      effectiveFrom: String(p.effectiveFrom ?? effFrom).slice(0, 10),
      effectiveTo: String(p.effectiveTo ?? "2027-12-31").slice(0, 10),
      active: Boolean(p.active),
      minSubtotalDh: p.minSubtotalDh !== void 0 ? Math.max(0, Number(p.minSubtotalDh) || 0) : void 0
    })) : prev.promoCodes;
    store.pricing = {
      version: prev.version + 1,
      currency: "MAD",
      effectiveFrom: effFrom,
      effectiveTo: effTo,
      plates: cleanPlates,
      accessories: cleanAccessories,
      deliveryZones: cleanZones,
      b2bTiers: cleanTiers,
      promoCodes: cleanPromos,
      installationOujdaFeeDh: Math.max(0, Number(incoming.installationOujdaFeeDh ?? prev.installationOujdaFeeDh)),
      installationOujdaActive: Boolean(incoming.installationOujdaActive ?? prev.installationOujdaActive),
      history: [...newHistory, ...prev.history].slice(0, 200)
    };
    recordAudit({
      actor,
      role,
      category: "pricing",
      action: `Mise \xE0 jour grille tarifaire v${store.pricing.version}`,
      target: `${newHistory.length} changement(s)`,
      details: `Effet du ${effFrom}${effTo ? ` au ${effTo}` : ""}. Les snapshots des commandes existantes demeurent fig\xE9s.`,
      severity: "warning"
    });
    res.json({ pricing: store.pricing, changedCount: newHistory.length });
  });
  app.get("/api/admin/settings", requireAuth, (_req, res) => {
    res.json({ settings: store.settings });
  });
  app.put("/api/admin/settings", requireAuth, requireRoles(["admin"]), async (req, res) => {
    const incoming = req.body?.settings;
    if (!incoming) {
      res.status(400).json({ error: "Param\xE8tres manquants." });
      return;
    }
    const nextIntegrations = incoming.integrations ?? store.settings.integrations;
    const [notifOk, dropOk] = await Promise.all([
      isValidWebhookUrl(nextIntegrations.notificationsWebhookUrl),
      isValidWebhookUrl(nextIntegrations.dropshippingWebhookUrl)
    ]);
    if (!notifOk || !dropOk) {
      res.status(400).json({
        error: "URL de webhook invalide (seules les adresses HTTP/HTTPS publiques sont autoris\xE9es)."
      });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    store.settings = {
      general: { ...store.settings.general, ...incoming.general ?? {}, currency: "MAD" },
      billing: {
        ...store.settings.billing,
        ...incoming.billing ?? {},
        vatRatePct: Math.max(0, Math.min(30, Number(incoming.billing?.vatRatePct ?? store.settings.billing.vatRatePct)))
      },
      legal: {
        ...store.settings.legal,
        ...incoming.legal ?? {},
        kycRetentionDays: Math.max(7, Math.min(365, Number(incoming.legal?.kycRetentionDays ?? store.settings.legal.kycRetentionDays)))
      },
      integrations: {
        ...store.settings.integrations,
        ...nextIntegrations,
        whatsappAutoSendWired: false
        // Honest: no real WhatsApp Business API webhook wired in this build
      },
      updatedAt: nowIso,
      updatedBy: req.session.displayName
    };
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "settings",
      action: "Mise \xE0 jour param\xE8tres plateforme",
      target: "/admin/settings",
      details: `Maintenance : ${store.settings.general.maintenanceMode ? "active" : "inactive"} \xB7 R\xE9tention KYC : ${store.settings.legal.kycRetentionDays} j.`,
      severity: "info"
    });
    res.json({ settings: store.settings });
  });
  app.get("/api/admin/accounts", requireAuth, requireRoles(["admin", "readonly"]), (_req, res) => {
    res.json({ accounts: store.accounts });
  });
  app.post("/api/admin/accounts", requireAuth, requireRoles(["admin"]), (req, res) => {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const displayName = String(req.body?.displayName ?? "").trim();
    const role = req.body?.role === "admin" || req.body?.role === "operator_kyc" || req.body?.role === "readonly" ? req.body.role : "readonly";
    if (!email.includes("@") || !displayName) {
      res.status(400).json({ error: "Nom et e-mail valides requis." });
      return;
    }
    if (store.accounts.some((a) => a.email.toLowerCase() === email)) {
      res.status(409).json({ error: "Un compte existe d\xE9j\xE0 avec cet e-mail." });
      return;
    }
    const created = {
      id: `acc-${crypto4.randomBytes(4).toString("hex")}`,
      email,
      displayName: displayName.slice(0, 80),
      role,
      active: true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      lastLoginAt: null
    };
    store.accounts.push(created);
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "rbac",
      action: "Cr\xE9ation compte Back-Office",
      target: email,
      details: `R\xF4le attribu\xE9 : ${role}.`,
      severity: "success"
    });
    res.status(201).json({ account: created });
  });
  app.patch("/api/admin/accounts/:id", requireAuth, requireRoles(["admin"]), (req, res) => {
    const account = store.accounts.find((a) => a.id === req.params.id);
    if (!account) {
      res.status(404).json({ error: "Compte introuvable." });
      return;
    }
    if (account.id === req.session.sub && req.body?.active === false) {
      res.status(400).json({ error: "Vous ne pouvez pas r\xE9voquer votre propre compte actif." });
      return;
    }
    const prevRole = account.role;
    const prevActive = account.active;
    if (req.body?.role === "admin" || req.body?.role === "operator_kyc" || req.body?.role === "readonly") {
      account.role = req.body.role;
    }
    if (typeof req.body?.active === "boolean") {
      account.active = req.body.active;
    }
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "rbac",
      action: account.active ? "Modification r\xF4le RBAC" : "R\xE9vocation d\u2019acc\xE8s",
      target: account.email,
      details: `R\xF4le ${prevRole} \u2192 ${account.role} \xB7 Statut ${prevActive ? "actif" : "r\xE9voqu\xE9"} \u2192 ${account.active ? "actif" : "r\xE9voqu\xE9"}.`,
      severity: account.active ? "warning" : "danger"
    });
    res.json({ account });
  });
  app.get("/api/admin/orders", requireAuth, (req, res) => {
    const status = String(req.query.status ?? "all");
    const city = String(req.query.city ?? "all").toLowerCase();
    const customerType = String(req.query.type ?? "all");
    const q = String(req.query.q ?? "").trim().toLowerCase();
    const filtered = store.orders.filter((o) => {
      if (status !== "all" && o.status !== status) return false;
      if (city !== "all" && o.customer.city.toLowerCase() !== city) return false;
      if (customerType === "b2b" && !o.isB2b) return false;
      if (customerType === "b2c" && o.isB2b) return false;
      if (!q) return true;
      return o.id.toLowerCase().includes(q) || o.customer.phone.toLowerCase().includes(q) || o.customer.fullName.toLowerCase().includes(q) || o.customer.city.toLowerCase().includes(q);
    });
    res.json({ orders: filtered, totalCount: store.orders.length });
  });
  app.post("/api/admin/orders/:id/transition", requireAuth, requireRoles(["admin", "operator_kyc"]), (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    const nextStatus = req.body?.status;
    const note = typeof req.body?.note === "string" ? req.body.note : void 0;
    const check = validateOrderTransition(order, nextStatus, req.session.role, note);
    if (!check.allowed) {
      res.status(400).json({ error: check.error });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const prevStatus = order.status;
    order.status = nextStatus;
    order.updatedAt = nowIso;
    order.statusHistory.push(
      buildTransitionEntry(prevStatus, nextStatus, req.session.displayName, req.session.role, note, nowIso)
    );
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "orders",
      action: `Transition ${prevStatus} \u2192 ${nextStatus}`,
      target: order.id,
      details: note ? `Motif / note : ${note}` : "Transition valid\xE9e par la machine \xE0 \xE9tats serveur.",
      severity: nextStatus === "rejected" || nextStatus === "cancelled" ? "danger" : "success"
    });
    res.json({ order });
  });
  app.patch("/api/admin/orders/:id/tracking", requireAuth, requireRoles(["admin", "operator_kyc"]), (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    const carrier = req.body?.carrier;
    if (carrier === "AMANA" || carrier === "Cathedis (Cat)" || carrier === "Lux Livraison") {
      order.carrier = carrier;
    }
    if (typeof req.body?.parcelNumber === "string") {
      order.parcelNumber = req.body.parcelNumber.trim().slice(0, 64) || "EN-ATTENTE";
    }
    order.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "orders",
      action: "Mise \xE0 jour suivi transporteur",
      target: order.id,
      details: `${order.carrier} \xB7 ${order.parcelNumber}`,
      severity: "info"
    });
    res.json({ order });
  });
  app.get("/api/admin/orders/:id/whatsapp-link", requireAuth, (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    const target = req.query.target === "workshop" ? store.settings.general.officialWhatsapp : order.customer.phone;
    const link = buildHonestWhatsAppLink(target, order);
    res.json({
      ...link,
      webhookConfigured: store.settings.integrations.notificationsWebhookActive,
      notice: "Aucun envoi automatique WhatsApp n\u2019a \xE9t\xE9 d\xE9clench\xE9 : ce lien ouvre la conversation pr\xE9-remplie."
    });
  });
  app.post("/api/admin/orders/:id/kyc/upload", requireAuth, requireRoles(["admin", "operator_kyc"]), (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: "Commande introuvable." });
      return;
    }
    const mime = String(req.body?.mimeType ?? "");
    const fileName = String(req.body?.fileName ?? "document");
    const b64 = String(req.body?.contentBase64 ?? "");
    if (!ALLOWED_KYC_MIME_TYPES.includes(mime)) {
      res.status(400).json({ error: "Type MIME non autoris\xE9 (JPG, PNG, PDF uniquement)." });
      return;
    }
    const bytes = Buffer.from(b64, "base64");
    if (bytes.length === 0 || bytes.length > MAX_KYC_BYTES) {
      res.status(400).json({ error: "Taille de fichier invalide (max 10 Mo)." });
      return;
    }
    if (!verifyMagicBytes(bytes, mime)) {
      res.status(400).json({ error: "Signature binaire non conforme au format d\xE9clar\xE9." });
      return;
    }
    const ext = mime === "application/pdf" ? "pdf" : mime === "image/png" ? "png" : "jpg";
    const storageKey = `${order.id}-${crypto4.randomBytes(8).toString("hex")}.${ext}`;
    const dest = resolveVaultPath(storageKey);
    if (!dest) {
      res.status(400).json({ error: "Nom de stockage refus\xE9." });
      return;
    }
    if (allowDisk) {
      fs3.writeFileSync(dest, bytes);
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    order.kycDocument = {
      id: `kyc-${crypto4.randomBytes(6).toString("hex")}`,
      originalName: path3.basename(fileName).slice(0, 120),
      mimeType: mime,
      sizeBytes: bytes.length,
      storageKey,
      status: "uploaded",
      uploadedAt: nowIso,
      reviewedBy: null,
      reviewedAt: null,
      rejectionReason: null,
      deletedAt: null
    };
    order.updatedAt = nowIso;
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "kyc",
      action: "D\xE9p\xF4t coffre priv\xE9 KYC",
      target: order.id,
      details: `${order.kycDocument.originalName} (${mime}, ${bytes.length} octets) stock\xE9 hors racine publique.`,
      severity: "info"
    });
    res.status(201).json({ order });
  });
  app.post("/api/admin/orders/:id/kyc/signed-url", requireAuth, requireRoles(["admin", "operator_kyc"]), async (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order || !order.kycDocument || order.kycDocument.status === "deleted") {
      res.status(404).json({ error: "Aucun document KYC disponible pour cette commande." });
      return;
    }
    const ttlSeconds = 120;
    const expiresAt = Date.now() + ttlSeconds * 1e3;
    const token = await signToken({
      orderId: order.id,
      docId: order.kycDocument.id,
      storageKey: order.kycDocument.storageKey,
      exp: expiresAt
    });
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "kyc",
      action: "Acc\xE8s URL temporaire sign\xE9e KYC",
      target: order.id,
      details: `Lien priv\xE9 \xE9mis (validit\xE9 ${ttlSeconds}s, aucun bucket public).`,
      severity: "info"
    });
    res.json({
      url: `/api/kyc/signed/${token}`,
      expiresAt: new Date(expiresAt).toISOString(),
      ttlSeconds
    });
  });
  app.get("/api/kyc/signed/:token", async (req, res) => {
    const payload = await verifyToken(req.params.token);
    if (!payload) {
      res.status(403).json({ error: "Lien sign\xE9 invalide ou expir\xE9." });
      return;
    }
    let docMeta = null;
    let label = payload.orderId;
    if (payload.kind === "carte_grise_file") {
      const dossier = cgStoreRef?.dossiers.find((d) => d.id === payload.orderId);
      const file = dossier?.rectoFile?.id === payload.docId ? dossier.rectoFile : dossier?.versoFile?.id === payload.docId ? dossier.versoFile : dossier?.fileHistory.find((f) => f.id === payload.docId);
      if (dossier && file && !file.purgedAt) {
        docMeta = file;
        label = `${dossier.id} (${file.side} v${file.version})`;
      }
    } else if (payload.kind === "network_kyc") {
      const nOrder = netStoreRef?.orders.find((o) => o.id === payload.orderId);
      if (nOrder?.kycDocument && nOrder.kycDocument.id === payload.docId && nOrder.kycDocument.status !== "purged") {
        docMeta = nOrder.kycDocument;
        label = nOrder.id;
      }
    } else if (payload.kind === "partner_doc") {
      const partner = netStoreRef?.partners.find((p) => p.id === payload.orderId);
      const pDoc = partner?.verificationDocs.find((d) => d.id === payload.docId);
      if (partner && pDoc && pDoc.status !== "purged") {
        docMeta = pDoc;
        label = partner.id;
      }
    } else {
      const order = store.orders.find((o) => o.id === payload.orderId);
      if (order?.kycDocument && order.kycDocument.id === payload.docId && order.kycDocument.status !== "deleted") {
        docMeta = order.kycDocument;
        label = order.id;
      }
    }
    if (!docMeta || docMeta.storageKey !== payload.storageKey) {
      res.status(404).json({ error: "Document supprim\xE9 ou introuvable." });
      return;
    }
    const resolved = resolveVaultPath(payload.storageKey);
    if (!resolved || !allowDisk || !fs3.existsSync(resolved)) {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Cache-Control", "private, no-store");
      res.send(
        `BLAKTY Coffre-fort priv\xE9 (mode d\xE9monstration local)
R\xE9f\xE9rence : ${label}
Fichier : ${docMeta.originalName}
Statut : ${docMeta.status}
Note : Aucune pi\xE8ce r\xE9elle stock\xE9e sur disque pour ce dossier de d\xE9monstration.`
      );
      return;
    }
    res.setHeader("Content-Type", docMeta.mimeType);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Disposition", `inline; filename="${docMeta.originalName.replace(/[^a-zA-Z0-9._-]/g, "_")}"`);
    res.sendFile(resolved);
  });
  app.post("/api/admin/orders/:id/kyc/decision", requireAuth, requireRoles(["admin", "operator_kyc"]), (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order || !order.kycDocument || order.kycDocument.status === "deleted") {
      res.status(404).json({ error: "Document KYC introuvable ou d\xE9j\xE0 purg\xE9." });
      return;
    }
    const decision = req.body?.decision;
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    if (decision !== "verified" && decision !== "rejected") {
      res.status(400).json({ error: "D\xE9cision invalide (verified ou rejected)." });
      return;
    }
    if (decision === "rejected" && reason.length < 4) {
      res.status(400).json({ error: "Motif obligatoire pour rejeter une carte grise (min 4 caract\xE8res)." });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    order.kycDocument.status = decision;
    order.kycDocument.reviewedBy = req.session.displayName;
    order.kycDocument.reviewedAt = nowIso;
    order.kycDocument.rejectionReason = decision === "rejected" ? reason : null;
    if (decision === "verified" && order.status === "kyc_pending") {
      order.statusHistory.push(
        buildTransitionEntry(order.status, "kyc_verified", req.session.displayName, req.session.role, "Carte grise v\xE9rifi\xE9e", nowIso)
      );
      order.status = "kyc_verified";
    } else if (decision === "rejected" && (order.status === "kyc_pending" || order.status === "submitted")) {
      order.statusHistory.push(
        buildTransitionEntry(order.status, "rejected", req.session.displayName, req.session.role, reason, nowIso)
      );
      order.status = "rejected";
    }
    order.updatedAt = nowIso;
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "kyc",
      action: decision === "verified" ? "Carte grise v\xE9rifi\xE9e" : "Carte grise rejet\xE9e",
      target: order.id,
      details: decision === "rejected" ? `Motif : ${reason}` : "Contr\xF4le humain valid\xE9.",
      severity: decision === "verified" ? "success" : "danger"
    });
    res.json({ order });
  });
  app.post("/api/admin/orders/:id/kyc/purge", requireAuth, requireRoles(["admin"]), (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order || !order.kycDocument) {
      res.status(404).json({ error: "Document introuvable." });
      return;
    }
    const resolved = resolveVaultPath(order.kycDocument.storageKey);
    if (allowDisk && resolved && fs3.existsSync(resolved)) {
      fs3.unlinkSync(resolved);
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    order.kycDocument.status = "deleted";
    order.kycDocument.deletedAt = nowIso;
    order.updatedAt = nowIso;
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "kyc",
      action: "Purge KYC (Loi 09-08)",
      target: order.id,
      details: `Pi\xE8ce supprim\xE9e conform\xE9ment \xE0 la politique de r\xE9tention (${store.settings.legal.kycRetentionDays} jours).`,
      severity: "warning"
    });
    res.json({ order });
  });
  app.get("/api/admin/audit", requireAuth, (req, res) => {
    const category = String(req.query.category ?? "all");
    const q = String(req.query.q ?? "").trim().toLowerCase();
    const filtered = store.auditLogs.filter((entry) => {
      if (category !== "all" && entry.category !== category) return false;
      if (!q) return true;
      return entry.action.toLowerCase().includes(q) || entry.actor.toLowerCase().includes(q) || entry.target.toLowerCase().includes(q) || entry.details.toLowerCase().includes(q);
    });
    res.json({ logs: filtered });
  });
  app.get("/api/admin/export/:resource", requireAuth, requireRoles(["admin", "operator_kyc", "readonly"]), (req, res) => {
    const resource = req.params.resource;
    const format = req.query.format === "json" ? "json" : "csv";
    recordAudit({
      actor: req.session.displayName,
      role: req.session.role,
      category: "export",
      action: `Export ${resource} (${format.toUpperCase()})`,
      target: resource,
      details: "Export g\xE9n\xE9r\xE9 depuis le Back-Office (protection formules CSV active).",
      severity: "info"
    });
    if (resource === "orders") {
      if (format === "json") {
        res.setHeader("Content-Disposition", 'attachment; filename="blakty-commandes.json"');
        res.json(store.orders);
        return;
      }
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="blakty-commandes.csv"');
      res.send(exportOrdersToCsv(store.orders));
      return;
    }
    if (resource === "pricing-history") {
      if (format === "json") {
        res.setHeader("Content-Disposition", 'attachment; filename="blakty-historique-tarifs.json"');
        res.json(store.pricing.history);
        return;
      }
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="blakty-historique-tarifs.csv"');
      res.send(exportPricingHistoryToCsv(store.pricing.history));
      return;
    }
    res.status(404).json({ error: "Ressource exportable inconnue." });
  });
  const isAdminTokenActive = (payload) => {
    const account = store.accounts.find((a) => a.id === payload.sub);
    return Boolean(account && account.active && ["admin", "operator_kyc", "readonly"].includes(account.role));
  };
  const netStoreRef = mountPartnerNetworkRoutes({
    app,
    dataDir,
    vaultDir,
    allowDisk,
    allowPilotDemoAuth,
    signToken,
    verifyToken,
    resolveVaultPath,
    recordAudit,
    isAdminTokenActive: (payload) => {
      const account = store.accounts.find((a) => a.id === payload.sub);
      return Boolean(account && account.active && account.role === "admin");
    }
  }).netStore;
  const cgStoreRef = mountCarteGriseRoutes({
    app,
    allowDisk,
    signToken,
    verifyToken,
    isAdminTokenActive,
    resolveVaultPath,
    requireAuth,
    requireRoles,
    getRetentionDays: () => store.settings.legal.kycRetentionDays,
    recordAudit
  }).cgStore;
  mountWorkshopDiscoveryRoutes({
    app,
    getPartners: () => netStoreRef.partners
  });
  app.use((err, req, res, _next) => {
    if (err?.type === "entity.too.large") {
      res.status(413).json({ error: "Charge utile trop volumineuse." });
      return;
    }
    const status = typeof err?.status === "number" && err.status >= 400 && err.status < 600 ? err.status : 500;
    logger.error({ requestId: req.requestId, status, err: err?.message }, "unhandled_error");
    res.status(status).json({
      error: isProd && status >= 500 ? "Erreur interne du serveur." : err?.message || "Erreur serveur.",
      requestId: req.requestId
    });
  });
  return { app, store, netStore: netStoreRef, cgStore: cgStoreRef };
}

// server.ts
async function startServer() {
  const PORT = Number(process.env.PORT || 3e3);
  const isProd = process.env.NODE_ENV === "production";
  const strictProdConfig = process.env.STRICT_PROD_CONFIG === "true";
  const appOptions = {};
  if (isProd && !strictProdConfig) {
    if (!(process.env.SESSION_SECRET ?? "").trim()) {
      logger.warn(
        "SESSION_SECRET absent en production : g\xE9n\xE9ration d\u2019une cl\xE9 \xE9ph\xE9m\xE8re CSPRNG par instance (d\xE9finissez SESSION_SECRET pour persister les sessions multi-instances)."
      );
      appOptions.sessionSecret = crypto5.randomBytes(32).toString("hex");
    }
    if (!(process.env.RETENTION_KYC_DAYS ?? "").trim()) {
      logger.warn(
        "RETENTION_KYC_DAYS absent en production (TODO_LEGAL) : d\xE9marrage avec marqueur 0. D\xE9finissez RETENTION_KYC_DAYS (7..365) apr\xE8s validation CNDP."
      );
      appOptions.retentionKycDays = 0;
    }
  }
  const { app } = createBlaktyApp(appOptions);
  if (!isProd) {
    process.env.DISABLE_HMR ??= "true";
    if (process.env.DISABLE_HMR === "true") {
      const viteClientNoop = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`;
      app.get("/@vite/client", (_req, res) => {
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.send(viteClientNoop);
      });
    }
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path4.resolve(process.cwd(), "dist");
    if (fs4.existsSync(distPath)) {
      app.use(express2.static(distPath));
      app.get("*", (req, res, next) => {
        if (req.path.startsWith("/api/")) {
          next();
          return;
        }
        res.sendFile(path4.join(distPath, "index.html"));
      });
    }
  }
  const server = app.listen(PORT, "0.0.0.0", () => {
    logger.info({ port: PORT, env: process.env.NODE_ENV || "development" }, "server_started");
  });
  const shutdown = (signal) => {
    logger.info({ signal }, "shutdown_initiated");
    const forceTimer = setTimeout(() => {
      logger.error("shutdown_forced_timeout");
      process.exit(1);
    }, 4500);
    forceTimer.unref();
    server.close(() => {
      clearTimeout(forceTimer);
      logger.info("shutdown_complete");
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
startServer().catch((err) => {
  logger.error({ err: err instanceof Error ? err.message : String(err) }, "server_start_failed");
  process.exit(1);
});
