/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RawPlayer, Fixture } from './types';

// Real-world player age lookup table
export const REAL_PLAYER_AGES: { [key: string]: number } = {
  // Beşiktaş
  "Mert Günok": 35,
  "Gabriel Paulista": 33,
  "Felix Uduokhai": 26,
  "Jonas Svensson": 31,
  "Arthur Masuaku": 30,
  "Gedson Fernandes": 25,
  "Al-Musrati": 28,
  "Rafa Silva": 31,
  "Milot Rashica": 28,
  "Ernest Muçi": 23,
  "Ciro Immobile": 34,
  "Ersin Destanoglu": 23,
  "Tayyib Talha Sanuc": 24,
  "Necip Uysal": 33,
  "Emirhan Topcu": 23,
  "Bakhtiyor Zaynutdinov": 26,
  "Salih Ucan": 30,
  "Jean Onana": 24,
  "Cher Ndour": 19,
  "Alex Oxlade-Chamberlain": 30,
  "Can Keleş": 22,
  "Mustafa Hekimoglu": 17,

  // Galatasaray
  "Fernando Muslera": 38,
  "Davinson Sanchez": 28,
  "Abdulkerim Bardakci": 29,
  "Baris Alper Yilmaz": 24,
  "Ismail Jakobs": 25,
  "Lucas Torreira": 28,
  "Gabriel Sara": 25,
  "Dries Mertens": 37,
  "Roland Sallai": 27,
  "Yunus Akgun": 24,
  "Victor Osimhen": 25,
  "Günay Güvenç": 32,
  "Victor Nelsson": 25,
  "Kaan Ayhan": 29,
  "Metehan Baltaci": 21,
  "Eias Jelert": 21,
  "Elias Jelert": 21,
  "Berkan Kutlu": 26,
  "Kerem Demirbay": 30,
  "Yusuf Demir": 21,
  "Hakim Ziyech": 31,
  "Michy Batshuayi": 30,
  "Mauro Icardi": 31,

  // Fenerbahçe
  "Dominik Livakovic": 29,
  "Caglar Soyuncu": 28,
  "Alexander Djiku": 29,
  "Bright Osayi-Samuel": 26,
  "Jayden Oosterwolde": 23,
  "Sofyan Amrabat": 27,
  "Fred": 31,
  "Sebastian Szymanski": 25,
  "Irfan Can Kahveci": 28,
  "Allan Saint-Maximin": 27,
  "Youssef En-Nesyri": 27,
  "Irfan Can Egribayat": 25,
  "Samet Akaydin": 30,
  "Rodrigo Becao": 28,
  "Mert Müldür": 25,
  "Levent Mercan": 23,
  "Ismail Yuksek": 25,
  "Mert Hakan Yandas": 29,
  "Bartug Elmaz": 21,
  "Oguz Aydin": 23,
  "Cengiz Under": 26,
  "Cenk Tosun": 33,

  // Trabzonspor
  "Ugurcan Cakir": 28,
  "Stefan Savic": 33,
  "Stefano Denswil": 31,
  "Pedro Malheiro": 23,
  "Eren Elmali": 23,
  "John Lundstram": 30,
  "Okay Yokuslu": 30,
  "Enis Bardhi": 28,
  "Edin Visca": 34,
  "Mislav Orsic": 31,
  "Simon Banza": 27,
  "Taha Tepe": 23,
  "Arseniy Batagov": 22,
  "Huseyin Turkmen": 26,
  "Serkan Asan": 25,
  "Arif Bosluk": 21,
  "Batista Mendy": 24,
  "Ozan Tufan": 29,
  "Umeyr Gunduz": 22,
  "Cihan Canak": 19,
  "Denis Dragus": 25,
  "Enis Destan": 22,

  // Real legendary free agents
  "Alexander Nubel": 27,
  "Kristjan Asllani": 22,
  "Semih Kilicsoy": 18,
  "Arda Güler": 19,
  "Ferdi Kadıoğlu": 24,
  "Kerem Aktürkoğlu": 25
};

// Real core players for the 4 Super Lig clubs (Starters)
const STARTERS_PLAYERS: Omit<RawPlayer, 'Yas'>[] = [
  // --- BEŞİKTAŞ ---
  { Ad: "Mert Günok", Takim: "Besiktas", Mevki: "GK", Rol: "skS", Sut: 0, Top_Tasma: 1, Pas: 4, Top_Calma: 0, Pas_Arasi: 0, Orta: 0, Hava: 13, Kurtaris: 15, Dayaniklik: 15, Fiyat: 2000000 },
  { Ad: "Gabriel Paulista", Takim: "Besiktas", Mevki: "DC", Rol: "bpdD", Sut: 1, Top_Tasma: 2, Pas: 5, Top_Calma: 15, Pas_Arasi: 16, Orta: 0, Hava: 16, Kurtaris: 0, Dayaniklik: 14, Fiyat: 4000000 },
  { Ad: "Felix Uduokhai", Takim: "Besiktas", Mevki: "DC", Rol: "bpdD", Sut: 1, Top_Tasma: 2, Pas: 4, Top_Calma: 14, Pas_Arasi: 15, Orta: 1, Hava: 17, Kurtaris: 0, Dayaniklik: 15, Fiyat: 8500000 },
  { Ad: "Jonas Svensson", Takim: "Besiktas", Mevki: "DR", Rol: "fbA", Sut: 2, Top_Tasma: 5, Pas: 5, Top_Calma: 13, Pas_Arasi: 13, Orta: 7, Hava: 10, Kurtaris: 0, Dayaniklik: 16, Fiyat: 3000000 },
  { Ad: "Arthur Masuaku", Takim: "Besiktas", Mevki: "DL", Rol: "fbA", Sut: 3, Top_Tasma: 7, Pas: 6, Top_Calma: 12, Pas_Arasi: 12, Orta: 9, Hava: 11, Kurtaris: 0, Dayaniklik: 14, Fiyat: 4500000 },
  { Ad: "Gedson Fernandes", Takim: "Besiktas", Mevki: "MC", Rol: "svA", Sut: 5, Top_Tasma: 9, Pas: 7, Top_Calma: 16, Pas_Arasi: 15, Orta: 4, Hava: 12, Kurtaris: 0, Dayaniklik: 18, Fiyat: 19000000 },
  { Ad: "Al-Musrati", Takim: "Besiktas", Mevki: "MC", Rol: "svA", Sut: 4, Top_Tasma: 3, Pas: 8, Top_Calma: 14, Pas_Arasi: 16, Orta: 2, Hava: 15, Kurtaris: 0, Dayaniklik: 15, Fiyat: 13000000 },
  { Ad: "Rafa Silva", Takim: "Besiktas", Mevki: "AMC", Rol: "amA", Sut: 7, Top_Tasma: 10, Pas: 10, Top_Calma: 5, Pas_Arasi: 6, Orta: 6, Hava: 8, Kurtaris: 0, Dayaniklik: 16, Fiyat: 14000000 },
  { Ad: "Milot Rashica", Takim: "Besiktas", Mevki: "AMR", Rol: "ifA", Sut: 6, Top_Tasma: 8, Pas: 7, Top_Calma: 7, Pas_Arasi: 6, Orta: 8, Hava: 9, Kurtaris: 0, Dayaniklik: 16, Fiyat: 7500000 },
  { Ad: "Ernest Muçi", Takim: "Besiktas", Mevki: "AML", Rol: "ifA", Sut: 8, Top_Tasma: 8, Pas: 7, Top_Calma: 4, Pas_Arasi: 5, Orta: 5, Hava: 9, Kurtaris: 0, Dayaniklik: 14, Fiyat: 11000000 },
  { Ad: "Ciro Immobile", Takim: "Besiktas", Mevki: "ST", Rol: "af", Sut: 10, Top_Tasma: 5, Pas: 5, Top_Calma: 2, Pas_Arasi: 3, Orta: 2, Hava: 13, Kurtaris: 0, Dayaniklik: 13, Fiyat: 4000000 },

  // --- GALATASARAY ---
  { Ad: "Fernando Muslera", Takim: "Galatasaray", Mevki: "GK", Rol: "skS", Sut: 0, Top_Tasma: 1, Pas: 4, Top_Calma: 0, Pas_Arasi: 0, Orta: 0, Hava: 14, Kurtaris: 16, Dayaniklik: 16, Fiyat: 2500000 },
  { Ad: "Davinson Sanchez", Takim: "Galatasaray", Mevki: "DC", Rol: "bpdD", Sut: 2, Top_Tasma: 3, Pas: 5, Top_Calma: 16, Pas_Arasi: 15, Orta: 0, Hava: 17, Kurtaris: 0, Dayaniklik: 15, Fiyat: 22000000 },
  { Ad: "Abdulkerim Bardakci", Takim: "Galatasaray", Mevki: "DC", Rol: "bpdD", Sut: 3, Top_Tasma: 2, Pas: 6, Top_Calma: 14, Pas_Arasi: 14, Orta: 1, Hava: 16, Kurtaris: 0, Dayaniklik: 15, Fiyat: 5500000 },
  { Ad: "Baris Alper Yilmaz", Takim: "Galatasaray", Mevki: "DR", Rol: "fbA", Sut: 5, Top_Tasma: 8, Pas: 5, Top_Calma: 12, Pas_Arasi: 11, Orta: 7, Hava: 14, Kurtaris: 0, Dayaniklik: 18, Fiyat: 21000000 },
  { Ad: "Ismail Jakobs", Takim: "Galatasaray", Mevki: "DL", Rol: "fbA", Sut: 2, Top_Tasma: 6, Pas: 4, Top_Calma: 13, Pas_Arasi: 12, Orta: 6, Hava: 12, Kurtaris: 0, Dayaniklik: 15, Fiyat: 8000000 },
  { Ad: "Lucas Torreira", Takim: "Galatasaray", Mevki: "MC", Rol: "svA", Sut: 3, Top_Tasma: 4, Pas: 6, Top_Calma: 17, Pas_Arasi: 16, Orta: 2, Hava: 10, Kurtaris: 0, Dayaniklik: 17, Fiyat: 14500000 },
  { Ad: "Gabriel Sara", Takim: "Galatasaray", Mevki: "MC", Rol: "svA", Sut: 6, Top_Tasma: 7, Pas: 9, Top_Calma: 13, Pas_Arasi: 13, Orta: 8, Hava: 12, Kurtaris: 0, Dayaniklik: 16, Fiyat: 20000000 },
  { Ad: "Dries Mertens", Takim: "Galatasaray", Mevki: "AMC", Rol: "amA", Sut: 7, Top_Tasma: 6, Pas: 9, Top_Calma: 5, Pas_Arasi: 5, Orta: 6, Hava: 7, Kurtaris: 0, Dayaniklik: 12, Fiyat: 1500000 },
  { Ad: "Roland Sallai", Takim: "Galatasaray", Mevki: "AMR", Rol: "ifA", Sut: 6, Top_Tasma: 7, Pas: 7, Top_Calma: 7, Pas_Arasi: 7, Orta: 6, Hava: 11, Kurtaris: 0, Dayaniklik: 15, Fiyat: 12000000 },
  { Ad: "Yunus Akgun", Takim: "Galatasaray", Mevki: "AML", Rol: "ifA", Sut: 6, Top_Tasma: 8, Pas: 7, Top_Calma: 5, Pas_Arasi: 6, Orta: 6, Hava: 8, Kurtaris: 0, Dayaniklik: 15, Fiyat: 9000000 },
  { Ad: "Victor Osimhen", Takim: "Galatasaray", Mevki: "ST", Rol: "af", Sut: 10, Top_Tasma: 7, Pas: 5, Top_Calma: 4, Pas_Arasi: 4, Orta: 1, Hava: 19, Kurtaris: 0, Dayaniklik: 16, Fiyat: 75000000 },

  // --- FENERBAHÇE ---
  { Ad: "Dominik Livakovic", Takim: "Fenerbahce", Mevki: "GK", Rol: "skS", Sut: 0, Top_Tasma: 1, Pas: 2, Top_Calma: 0, Pas_Arasi: 0, Orta: 0, Hava: 11, Kurtaris: 14, Dayaniklik: 15, Fiyat: 11000000 },
  { Ad: "Caglar Soyuncu", Takim: "Fenerbahce", Mevki: "DC", Rol: "bpdD", Sut: 2, Top_Tasma: 2, Pas: 4, Top_Calma: 15, Pas_Arasi: 14, Orta: 0, Hava: 16, Kurtaris: 0, Dayaniklik: 14, Fiyat: 10000000 },
  { Ad: "Alexander Djiku", Takim: "Fenerbahce", Mevki: "DC", Rol: "bpdD", Sut: 1, Top_Tasma: 3, Pas: 5, Top_Calma: 15, Pas_Arasi: 15, Orta: 1, Hava: 15, Kurtaris: 0, Dayaniklik: 15, Fiyat: 9000000 },
  { Ad: "Bright Osayi-Samuel", Takim: "Fenerbahce", Mevki: "DR", Rol: "fbA", Sut: 3, Top_Tasma: 9, Pas: 4, Top_Calma: 13, Pas_Arasi: 12, Orta: 5, Hava: 11, Kurtaris: 0, Dayaniklik: 16, Fiyat: 8500000 },
  { Ad: "Jayden Oosterwolde", Takim: "Fenerbahce", Mevki: "DL", Rol: "fbA", Sut: 3, Top_Tasma: 8, Pas: 4, Top_Calma: 14, Pas_Arasi: 13, Orta: 4, Hava: 14, Kurtaris: 0, Dayaniklik: 16, Fiyat: 13000000 },
  { Ad: "Sofyan Amrabat", Takim: "Fenerbahce", Mevki: "MC", Rol: "svA", Sut: 3, Top_Tasma: 4, Pas: 7, Top_Calma: 15, Pas_Arasi: 15, Orta: 3, Hava: 13, Kurtaris: 0, Dayaniklik: 16, Fiyat: 10000000 },
  { Ad: "Fred", Takim: "Fenerbahce", Mevki: "MC", Rol: "svA", Sut: 5, Top_Tasma: 7, Pas: 7, Top_Calma: 14, Pas_Arasi: 14, Orta: 4, Hava: 11, Kurtaris: 0, Dayaniklik: 17, Fiyat: 6000000 },
  { Ad: "Sebastian Szymanski", Takim: "Fenerbahce", Mevki: "AMC", Rol: "amA", Sut: 6, Top_Tasma: 6, Pas: 7, Top_Calma: 11, Pas_Arasi: 10, Orta: 6, Hava: 10, Kurtaris: 0, Dayaniklik: 18, Fiyat: 16000000 },
  { Ad: "Irfan Can Kahveci", Takim: "Fenerbahce", Mevki: "AMR", Rol: "ifA", Sut: 7, Top_Tasma: 6, Pas: 8, Top_Calma: 6, Pas_Arasi: 6, Orta: 8, Hava: 9, Kurtaris: 0, Dayaniklik: 14, Fiyat: 9000000 },
  { Ad: "Allan Saint-Maximin", Takim: "Fenerbahce", Mevki: "AML", Rol: "ifA", Sut: 5, Top_Tasma: 10, Pas: 6, Top_Calma: 3, Pas_Arasi: 3, Orta: 6, Hava: 8, Kurtaris: 0, Dayaniklik: 14, Fiyat: 18000000 },
  { Ad: "Youssef En-Nesyri", Takim: "Fenerbahce", Mevki: "ST", Rol: "af", Sut: 7, Top_Tasma: 3, Pas: 3, Top_Calma: 3, Pas_Arasi: 4, Orta: 1, Hava: 18, Kurtaris: 0, Dayaniklik: 15, Fiyat: 16000000 },

  // --- TRABZONSPOR ---
  { Ad: "Ugurcan Cakir", Takim: "Trabzonspor", Mevki: "GK", Rol: "skS", Sut: 0, Top_Tasma: 1, Pas: 3, Top_Calma: 0, Pas_Arasi: 0, Orta: 0, Hava: 12, Kurtaris: 15, Dayaniklik: 16, Fiyat: 8000000 },
  { Ad: "Stefan Savic", Takim: "Trabzonspor", Mevki: "DC", Rol: "bpdD", Sut: 1, Top_Tasma: 1, Pas: 4, Top_Calma: 14, Pas_Arasi: 15, Orta: 0, Hava: 15, Kurtaris: 0, Dayaniklik: 13, Fiyat: 2000000 },
  { Ad: "Stefano Denswil", Takim: "Trabzonspor", Mevki: "DC", Rol: "bpdD", Sut: 2, Top_Tasma: 2, Pas: 5, Top_Calma: 13, Pas_Arasi: 13, Orta: 1, Hava: 14, Kurtaris: 0, Dayaniklik: 14, Fiyat: 1500000 },
  { Ad: "Pedro Malheiro", Takim: "Trabzonspor", Mevki: "DR", Rol: "fbA", Sut: 2, Top_Tasma: 6, Pas: 4, Top_Calma: 12, Pas_Arasi: 11, Orta: 6, Hava: 11, Kurtaris: 0, Dayaniklik: 15, Fiyat: 4000000 },
  { Ad: "Eren Elmali", Takim: "Trabzonspor", Mevki: "DL", Rol: "fbA", Sut: 2, Top_Tasma: 5, Pas: 4, Top_Calma: 13, Pas_Arasi: 12, Orta: 5, Hava: 13, Kurtaris: 0, Dayaniklik: 16, Fiyat: 4500000 },
  { Ad: "John Lundstram", Takim: "Trabzonspor", Mevki: "MC", Rol: "svA", Sut: 4, Top_Tasma: 3, Pas: 6, Top_Calma: 14, Pas_Arasi: 13, Orta: 3, Hava: 14, Kurtaris: 0, Dayaniklik: 16, Fiyat: 3500000 },
  { Ad: "Okay Yokuslu", Takim: "Trabzonspor", Mevki: "MC", Rol: "svA", Sut: 4, Top_Tasma: 3, Pas: 6, Top_Calma: 14, Pas_Arasi: 14, Orta: 2, Hava: 16, Kurtaris: 0, Dayaniklik: 15, Fiyat: 3000000 },
  { Ad: "Enis Bardhi", Takim: "Trabzonspor", Mevki: "AMC", Rol: "amA", Sut: 6, Top_Tasma: 5, Pas: 8, Top_Calma: 5, Pas_Arasi: 6, Orta: 7, Hava: 7, Kurtaris: 0, Dayaniklik: 14, Fiyat: 4500000 },
  { Ad: "Edin Visca", Takim: "Trabzonspor", Mevki: "AMR", Rol: "ifA", Sut: 6, Top_Tasma: 7, Pas: 8, Top_Calma: 5, Pas_Arasi: 6, Orta: 9, Hava: 7, Kurtaris: 0, Dayaniklik: 15, Fiyat: 1800000 },
  { Ad: "Mislav Orsic", Takim: "Trabzonspor", Mevki: "AML", Rol: "ifA", Sut: 7, Top_Tasma: 7, Pas: 5, Top_Calma: 3, Pas_Arasi: 4, Orta: 5, Hava: 8, Kurtaris: 0, Dayaniklik: 13, Fiyat: 2500000 },
  { Ad: "Simon Banza", Takim: "Trabzonspor", Mevki: "ST", Rol: "af", Sut: 8, Top_Tasma: 3, Pas: 4, Top_Calma: 2, Pas_Arasi: 4, Orta: 1, Hava: 16, Kurtaris: 0, Dayaniklik: 14, Fiyat: 8000000 }
];

// Real Backups/Substitutes to reach 22 players per club (11 starters + 11 bench)
const BACKUP_PLAYERS_RAW: { club: string; players: Omit<RawPlayer, 'Takim' | 'Yas'>[] }[] = [
  {
    club: "Besiktas",
    players: [
      { Ad: "Ersin Destanoglu", Mevki: "GK", Rol: "skS", Sut: 0, Top_Tasma: 1, Pas: 3, Top_Calma: 0, Pas_Arasi: 0, Orta: 0, Hava: 11, Kurtaris: 12, Dayaniklik: 14, Fiyat: 1500000 },
      { Ad: "Tayyib Talha Sanuc", Mevki: "DC", Rol: "bpdD", Sut: 2, Top_Tasma: 1, Pas: 3, Top_Calma: 12, Pas_Arasi: 11, Orta: 0, Hava: 14, Kurtaris: 0, Dayaniklik: 13, Fiyat: 2200000 },
      { Ad: "Necip Uysal", Mevki: "DR", Rol: "fbA", Sut: 1, Top_Tasma: 3, Pas: 4, Top_Calma: 11, Pas_Arasi: 12, Orta: 3, Hava: 11, Kurtaris: 0, Dayaniklik: 15, Fiyat: 800000 },
      { Ad: "Emirhan Topcu", Mevki: "DC", Rol: "bpdD", Sut: 2, Top_Tasma: 2, Pas: 4, Top_Calma: 13, Pas_Arasi: 12, Orta: 2, Hava: 13, Kurtaris: 0, Dayaniklik: 14, Fiyat: 3000000 },
      { Ad: "Bakhtiyor Zaynutdinov", Mevki: "DL", Rol: "fbA", Sut: 4, Top_Tasma: 5, Pas: 5, Top_Calma: 12, Pas_Arasi: 11, Orta: 5, Hava: 12, Kurtaris: 0, Dayaniklik: 14, Fiyat: 4000000 },
      { Ad: "Salih Ucan", Mevki: "MC", Rol: "svA", Sut: 4, Top_Tasma: 4, Pas: 7, Top_Calma: 11, Pas_Arasi: 11, Orta: 5, Hava: 10, Kurtaris: 0, Dayaniklik: 14, Fiyat: 2500000 },
      { Ad: "Jean Onana", Mevki: "MC", Rol: "svA", Sut: 3, Top_Tasma: 3, Pas: 5, Top_Calma: 13, Pas_Arasi: 12, Orta: 2, Hava: 14, Kurtaris: 0, Dayaniklik: 15, Fiyat: 2000000 },
      { Ad: "Cher Ndour", Mevki: "MC", Rol: "svA", Sut: 5, Top_Tasma: 6, Pas: 6, Top_Calma: 11, Pas_Arasi: 11, Orta: 4, Hava: 12, Kurtaris: 0, Dayaniklik: 14, Fiyat: 4500000 },
      { Ad: "Alex Oxlade-Chamberlain", Mevki: "AMC", Rol: "amA", Sut: 6, Top_Tasma: 7, Pas: 6, Top_Calma: 8, Pas_Arasi: 8, Orta: 5, Hava: 9, Kurtaris: 0, Dayaniklik: 12, Fiyat: 1800000 },
      { Ad: "Can Keleş", Mevki: "AMR", Rol: "ifA", Sut: 6, Top_Tasma: 7, Pas: 5, Top_Calma: 5, Pas_Arasi: 5, Orta: 6, Hava: 8, Kurtaris: 0, Dayaniklik: 13, Fiyat: 1500000 },
      { Ad: "Mustafa Hekimoglu", Mevki: "ST", Rol: "af", Sut: 7, Top_Tasma: 6, Pas: 4, Top_Calma: 2, Pas_Arasi: 3, Orta: 2, Hava: 12, Kurtaris: 0, Dayaniklik: 14, Fiyat: 2000000 }
    ]
  },
  {
    club: "Galatasaray",
    players: [
      { Ad: "Günay Güvenç", Mevki: "GK", Rol: "skS", Sut: 0, Top_Tasma: 1, Pas: 3, Top_Calma: 0, Pas_Arasi: 0, Orta: 0, Hava: 11, Kurtaris: 12, Dayaniklik: 14, Fiyat: 800000 },
      { Ad: "Victor Nelsson", Mevki: "DC", Rol: "bpdD", Sut: 1, Top_Tasma: 1, Pas: 4, Top_Calma: 15, Pas_Arasi: 14, Orta: 0, Hava: 16, Kurtaris: 0, Dayaniklik: 14, Fiyat: 14000000 },
      { Ad: "Kaan Ayhan", Mevki: "DR", Rol: "fbA", Sut: 4, Top_Tasma: 3, Pas: 6, Top_Calma: 13, Pas_Arasi: 14, Orta: 5, Hava: 13, Kurtaris: 0, Dayaniklik: 15, Fiyat: 4500000 },
      { Ad: "Metehan Baltaci", Mevki: "DC", Rol: "bpdD", Sut: 1, Top_Tasma: 1, Pas: 3, Top_Calma: 11, Pas_Arasi: 11, Orta: 1, Hava: 13, Kurtaris: 0, Dayaniklik: 13, Fiyat: 1000000 },
      { Ad: "Elias Jelert", Mevki: "DL", Rol: "fbA", Sut: 2, Top_Tasma: 7, Pas: 5, Top_Calma: 11, Pas_Arasi: 11, Orta: 6, Hava: 9, Kurtaris: 0, Dayaniklik: 16, Fiyat: 7500000 },
      { Ad: "Berkan Kutlu", Mevki: "MC", Rol: "svA", Sut: 4, Top_Tasma: 4, Pas: 5, Top_Calma: 13, Pas_Arasi: 12, Orta: 4, Hava: 10, Kurtaris: 0, Dayaniklik: 17, Fiyat: 3500000 },
      { Ad: "Kerem Demirbay", Mevki: "MC", Rol: "svA", Sut: 6, Top_Tasma: 5, Pas: 8, Top_Calma: 11, Pas_Arasi: 11, Orta: 6, Hava: 11, Kurtaris: 0, Dayaniklik: 13, Fiyat: 4000000 },
      { Ad: "Yusuf Demir", Mevki: "AMC", Rol: "amA", Sut: 5, Top_Tasma: 7, Pas: 6, Top_Calma: 4, Pas_Arasi: 4, Orta: 5, Hava: 7, Kurtaris: 0, Dayaniklik: 12, Fiyat: 2000000 },
      { Ad: "Hakim Ziyech", Mevki: "AMR", Rol: "ifA", Sut: 7, Top_Tasma: 7, Pas: 8, Top_Calma: 5, Pas_Arasi: 6, Orta: 8, Hava: 8, Kurtaris: 0, Dayaniklik: 12, Fiyat: 7000000 },
      { Ad: "Michy Batshuayi", Mevki: "ST", Rol: "af", Sut: 8, Top_Tasma: 6, Pas: 5, Top_Calma: 3, Pas_Arasi: 3, Orta: 2, Hava: 13, Kurtaris: 0, Dayaniklik: 14, Fiyat: 7500000 },
      { Ad: "Mauro Icardi", Mevki: "ST", Rol: "af", Sut: 9, Top_Tasma: 5, Pas: 6, Top_Calma: 2, Pas_Arasi: 2, Orta: 2, Hava: 15, Kurtaris: 0, Dayaniklik: 13, Fiyat: 15000000 }
    ]
  },
  {
    club: "Fenerbahce",
    players: [
      { Ad: "Irfan Can Egribayat", Mevki: "GK", Rol: "skS", Sut: 0, Top_Tasma: 1, Pas: 3, Top_Calma: 0, Pas_Arasi: 0, Orta: 0, Hava: 11, Kurtaris: 11, Dayaniklik: 13, Fiyat: 1200000 },
      { Ad: "Samet Akaydin", Mevki: "DC", Rol: "bpdD", Sut: 2, Top_Tasma: 1, Pas: 3, Top_Calma: 13, Pas_Arasi: 12, Orta: 0, Hava: 15, Kurtaris: 0, Dayaniklik: 14, Fiyat: 1800000 },
      { Ad: "Rodrigo Becao", Mevki: "DC", Rol: "bpdD", Sut: 1, Top_Tasma: 1, Pas: 3, Top_Calma: 14, Pas_Arasi: 14, Orta: 0, Hava: 16, Kurtaris: 0, Dayaniklik: 13, Fiyat: 8000000 },
      { Ad: "Mert Müldür", Mevki: "DR", Rol: "fbA", Sut: 3, Top_Tasma: 5, Pas: 5, Top_Calma: 12, Pas_Arasi: 12, Orta: 6, Hava: 11, Kurtaris: 0, Dayaniklik: 15, Fiyat: 4500000 },
      { Ad: "Levent Mercan", Mevki: "DL", Rol: "fbA", Sut: 4, Top_Tasma: 6, Pas: 5, Top_Calma: 11, Pas_Arasi: 11, Orta: 6, Hava: 10, Kurtaris: 0, Dayaniklik: 14, Fiyat: 2000000 },
      { Ad: "Ismail Yuksek", Mevki: "MC", Rol: "svA", Sut: 4, Top_Tasma: 5, Pas: 6, Top_Calma: 15, Pas_Arasi: 14, Orta: 3, Hava: 12, Kurtaris: 0, Dayaniklik: 17, Fiyat: 12000000 },
      { Ad: "Mert Hakan Yandas", Mevki: "MC", Rol: "svA", Sut: 5, Top_Tasma: 5, Pas: 6, Top_Calma: 11, Pas_Arasi: 11, Orta: 5, Hava: 10, Kurtaris: 0, Dayaniklik: 16, Fiyat: 1500000 },
      { Ad: "Bartug Elmaz", Mevki: "MC", Rol: "svA", Sut: 3, Top_Tasma: 4, Pas: 6, Top_Calma: 11, Pas_Arasi: 11, Orta: 4, Hava: 10, Kurtaris: 0, Dayaniklik: 14, Fiyat: 1000000 },
      { Ad: "Oguz Aydin", Mevki: "AMR", Rol: "ifA", Sut: 6, Top_Tasma: 7, Pas: 5, Top_Calma: 5, Pas_Arasi: 6, Orta: 6, Hava: 10, Kurtaris: 0, Dayaniklik: 15, Fiyat: 4000000 },
      { Ad: "Cengiz Under", Mevki: "AMR", Rol: "ifA", Sut: 7, Top_Tasma: 7, Pas: 6, Top_Calma: 4, Pas_Arasi: 4, Orta: 7, Hava: 8, Kurtaris: 0, Dayaniklik: 13, Fiyat: 8000000 },
      { Ad: "Cenk Tosun", Mevki: "ST", Rol: "af", Sut: 8, Top_Tasma: 4, Pas: 5, Top_Calma: 2, Pas_Arasi: 3, Orta: 2, Hava: 14, Kurtaris: 0, Dayaniklik: 13, Fiyat: 1200000 }
    ]
  },
  {
    club: "Trabzonspor",
    players: [
      { Ad: "Taha Tepe", Mevki: "GK", Rol: "skS", Sut: 0, Top_Tasma: 1, Pas: 2, Top_Calma: 0, Pas_Arasi: 0, Orta: 0, Hava: 11, Kurtaris: 11, Dayaniklik: 13, Fiyat: 600000 },
      { Ad: "Arseniy Batagov", Mevki: "DC", Rol: "bpdD", Sut: 1, Top_Tasma: 2, Pas: 5, Top_Calma: 12, Pas_Arasi: 12, Orta: 1, Hava: 13, Kurtaris: 0, Dayaniklik: 14, Fiyat: 3500000 },
      { Ad: "Huseyin Turkmen", Mevki: "DC", Rol: "bpdD", Sut: 1, Top_Tasma: 1, Pas: 3, Top_Calma: 11, Pas_Arasi: 11, Orta: 1, Hava: 13, Kurtaris: 0, Dayaniklik: 13, Fiyat: 700000 },
      { Ad: "Serkan Asan", Mevki: "DR", Rol: "fbA", Sut: 1, Top_Tasma: 4, Pas: 4, Top_Calma: 11, Pas_Arasi: 11, Orta: 5, Hava: 10, Kurtaris: 0, Dayaniklik: 14, Fiyat: 800000 },
      { Ad: "Arif Bosluk", Mevki: "DL", Rol: "fbA", Sut: 2, Top_Tasma: 4, Pas: 4, Top_Calma: 11, Pas_Arasi: 11, Orta: 5, Hava: 10, Kurtaris: 0, Dayaniklik: 14, Fiyat: 900000 },
      { Ad: "Batista Mendy", Mevki: "MC", Rol: "svA", Sut: 4, Top_Tasma: 6, Pas: 6, Top_Calma: 14, Pas_Arasi: 14, Orta: 3, Hava: 15, Kurtaris: 0, Dayaniklik: 16, Fiyat: 9500000 },
      { Ad: "Ozan Tufan", Mevki: "MC", Rol: "svA", Sut: 5, Top_Tasma: 5, Pas: 6, Top_Calma: 11, Pas_Arasi: 11, Orta: 5, Hava: 11, Kurtaris: 0, Dayaniklik: 15, Fiyat: 2800000 },
      { Ad: "Umeyr Gunduz", Mevki: "MC", Rol: "svA", Sut: 3, Top_Tasma: 4, Pas: 5, Top_Calma: 10, Pas_Arasi: 10, Orta: 4, Hava: 10, Kurtaris: 0, Dayaniklik: 13, Fiyat: 400000 },
      { Ad: "Cihan Canak", Mevki: "AMC", Rol: "amA", Sut: 5, Top_Tasma: 7, Pas: 6, Top_Calma: 5, Pas_Arasi: 5, Orta: 6, Hava: 8, Kurtaris: 0, Dayaniklik: 14, Fiyat: 3000000 },
      { Ad: "Denis Dragus", Mevki: "AMR", Rol: "ifA", Sut: 7, Top_Tasma: 8, Pas: 5, Top_Calma: 4, Pas_Arasi: 4, Orta: 4, Hava: 11, Kurtaris: 0, Dayaniklik: 14, Fiyat: 4000000 },
      { Ad: "Enis Destan", Mevki: "ST", Rol: "af", Sut: 7, Top_Tasma: 4, Pas: 4, Top_Calma: 3, Pas_Arasi: 3, Orta: 1, Hava: 15, Kurtaris: 0, Dayaniklik: 14, Fiyat: 4500000 }
    ]
  }
];

// Combine starters and backups
export const INITIAL_PLAYERS: RawPlayer[] = [
  ...STARTERS_PLAYERS.map(p => ({ ...p, Yas: REAL_PLAYER_AGES[p.Ad] || 26 })),
  ...BACKUP_PLAYERS_RAW.flatMap(group => 
    group.players.map(p => ({ ...p, Takim: group.club, Yas: REAL_PLAYER_AGES[p.Ad] || 25 }))
  )
];

// --- GENERATOR FOR 100+ TRANSFERS HAVUZU (DETAILED & IMMERSIVE) ---

const M_FIRST_TR = [
  "Burak", "Hakan", "Cengiz", "Kaan", "Merih", "Zeki", "Yusuf", "Okay", "Salih", "Dorukhan", 
  "Taylan", "Berkan", "Ozan", "Umut", "Enes", "Kenan", "Semih", "Can", "Kerem", "Emre", 
  "Arda", "Altay", "Uğurcan", "İrfan", "Serdar", "Samet", "Eren", "Cenk", "Batuhan", "Metehan",
  "Oğuzhan", "Ulaş", "Gökhan", "Caner", "Şener", "Doğan", "Onur", "Deniz", "Efe", "Tunay"
];

const M_LAST_TR = [
  "Yılmaz", "Çelik", "Kaya", "Şahin", "Demir", "Yıldız", "Öztürk", "Aydın", "Özdemir", "Arslan", 
  "Doğan", "Kılıç", "Aslan", "Çetin", "Kara", "Koç", "Kurt", "Güler", "Bulut", "Yalçın", 
  "Güneş", "Erdem", "Fidan", "Tekin", "Sarı", "Avcı", "Polat", "Aksu", "Köroğlu", "Özcan"
];

const M_FIRST_INT = [
  "Lucas", "Mateo", "Alex", "David", "James", "Robert", "Thomas", "Paul", "Marc", "Antoine", 
  "Hugo", "Leo", "Cristiano", "Lionel", "Kevin", "Luka", "Erling", "Kylian", "Karim", "Mohamed", 
  "Harry", "Luis", "Neymar", "Bruno", "Marcus", "Jude", "Declan", "Cole", "Jack", "Phil",
  "Alisson", "Virgil", "Darwin", "Alexis", "Bernardo", "Ruben", "Ederson", "Manuel", "Leroy", "Serge"
];

const M_LAST_INT = [
  "Silva", "Santos", "Fernandez", "Rodriguez", "Gomez", "Lopez", "Gonzalez", "Martinez", "Sanchez", "Perez", 
  "Smith", "Johnson", "Williams", "Brown", "Jones", "Miller", "Davis", "Garcia", "Wilson", "Taylor",
  "Mendes", "Alves", "Dias", "Kroos", "Müller", "Neuer", "Davies", "Kane", "Saka", "Rice"
];

const POSITIONS = ["GK", "DC", "DR", "DL", "MC", "AMC", "AMR", "AML", "ST"] as const;

function generateDeterministicTransferMarket(): RawPlayer[] {
  const market: RawPlayer[] = [
    // Real legendary free agents to seed the top
    { Ad: "Alexander Nubel", Takim: "Serbest", Mevki: "GK", Rol: "skS", Sut: 0, Top_Tasma: 2, Pas: 6, Top_Calma: 0, Pas_Arasi: 0, Orta: 0, Hava: 14, Kurtaris: 16, Dayaniklik: 16, Fiyat: 10000000, Yas: 27 },
    { Ad: "Kristjan Asllani", Takim: "Serbest", Mevki: "MC", Rol: "svA", Sut: 5, Top_Tasma: 6, Pas: 9, Top_Calma: 14, Pas_Arasi: 14, Orta: 6, Hava: 11, Kurtaris: 0, Dayaniklik: 16, Fiyat: 16000000, Yas: 22 },
    { Ad: "Semih Kilicsoy", Takim: "Serbest", Mevki: "ST", Rol: "af", Sut: 8, Top_Tasma: 8, Pas: 6, Top_Calma: 4, Pas_Arasi: 4, Orta: 4, Hava: 14, Kurtaris: 0, Dayaniklik: 15, Fiyat: 18000000, Yas: 18 },
    { Ad: "Arda Güler", Takim: "Serbest", Mevki: "AMC", Rol: "amA", Sut: 8, Top_Tasma: 9, Pas: 9, Top_Calma: 4, Pas_Arasi: 5, Orta: 7, Hava: 8, Kurtaris: 0, Dayaniklik: 14, Fiyat: 22000000, Yas: 19 },
    { Ad: "Ferdi Kadıoğlu", Takim: "Serbest", Mevki: "DL", Rol: "fbA", Sut: 5, Top_Tasma: 9, Pas: 7, Top_Calma: 13, Pas_Arasi: 13, Orta: 7, Hava: 10, Kurtaris: 0, Dayaniklik: 17, Fiyat: 17500000, Yas: 24 },
    { Ad: "Kerem Aktürkoğlu", Takim: "Serbest", Mevki: "AML", Rol: "ifA", Sut: 7, Top_Tasma: 8, Pas: 6, Top_Calma: 5, Pas_Arasi: 5, Orta: 6, Hava: 9, Kurtaris: 0, Dayaniklik: 16, Fiyat: 15000000, Yas: 25 }
  ];

  // We need to add at least 95 more players to reach over 100 total
  const totalToGenerate = 105;
  
  // Deterministic random generator so the list stays clean and stable during a single session,
  // but expands the pool fully.
  let seed = 42;
  function random(): number {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  }

  function pickRandom<T>(arr: T[] | readonly T[]): T {
    return arr[Math.floor(random() * arr.length)];
  }

  for (let i = 0; i < totalToGenerate; i++) {
    const isTurkish = random() > 0.45;
    const name = isTurkish 
      ? `${pickRandom(M_FIRST_TR)} ${pickRandom(M_LAST_TR)}`
      : `${pickRandom(M_FIRST_INT)} ${pickRandom(M_LAST_INT)}`;

    // Ensure no duplicates
    if (market.some(p => p.Ad === name)) {
      seed += i; // shift seed
      continue;
    }

    const mevki = pickRandom(POSITIONS);
    let rol = "af";
    if (mevki === "GK") rol = "skS";
    else if (mevki === "DC") rol = "bpdD";
    else if (mevki === "DR" || mevki === "DL") rol = "fbA";
    else if (mevki === "MC") rol = "svA";
    else if (mevki === "AMC") rol = "amA";
    else if (mevki === "AMR" || mevki === "AML") rol = "ifA";

    // Determine Tier (Tier 1: Wonderkid/Elite, Tier 2: Strong starter, Tier 3: Squad backup, Tier 4: Cheap/Veteran)
    const tierRand = random();
    let tier: 1 | 2 | 3 | 4 = 3;
    if (tierRand < 0.12) tier = 1; // 12% Wonderkids
    else if (tierRand < 0.38) tier = 2; // 26% Elite/Starters
    else if (tierRand < 0.80) tier = 3; // 42% Backups
    else tier = 4; // 20% Cheap veterans

    let baseMin = 3;
    let baseMax = 7;
    let priceBase = 1000000;
    let age = 24;

    if (tier === 1) {
      baseMin = 14;
      baseMax = 19;
      priceBase = Math.floor(18000000 + random() * 17000000); // 18M - 35M €
      age = Math.floor(17 + random() * 5); // 17 - 21
    } else if (tier === 2) {
      baseMin = 10;
      baseMax = 14;
      priceBase = Math.floor(7500000 + random() * 8500000); // 7.5M - 16M €
      age = Math.floor(22 + random() * 8); // 22 - 29
    } else if (tier === 3) {
      baseMin = 6;
      baseMax = 10;
      priceBase = Math.floor(2000000 + random() * 4000000); // 2M - 6M €
      age = Math.floor(20 + random() * 9); // 20 - 28
    } else {
      baseMin = 3;
      baseMax = 6;
      priceBase = Math.floor(300000 + random() * 1100000); // 300K - 1.4M €
      age = Math.floor(30 + random() * 7); // 30 - 36
    }

    // Attributes helper
    const attr = (isCore = false) => {
      const bonus = isCore ? 3 : 0;
      return Math.min(Math.max(Math.floor(baseMin + random() * (baseMax - baseMin + 1)) + bonus, 1), 20);
    };

    const isGK = mevki === "GK";

    const sut = isGK ? 0 : attr(mevki === "ST" || mevki === "AML" || mevki === "AMR");
    const topTasma = isGK ? 1 : attr(mevki === "AMR" || mevki === "AML" || mevki === "AMC");
    const pas = isGK ? attr() : attr(mevki === "MC" || mevki === "AMC");
    const topCalma = isGK ? 0 : attr(mevki === "DC" || mevki === "DR" || mevki === "DL" || mevki === "MC");
    const pasArasi = isGK ? 0 : attr(mevki === "DC" || mevki === "MC");
    const orta = isGK ? 0 : attr(mevki === "DR" || mevki === "DL" || mevki === "AMR" || mevki === "AML");
    const hava = attr(mevki === "DC" || mevki === "ST");
    const kurtaris = isGK ? attr(true) : 0;
    const dayaniklik = attr(true);

    market.push({
      Ad: name,
      Takim: "Serbest",
      Mevki: mevki,
      Rol: rol,
      Sut: sut,
      Top_Tasma: topTasma,
      Pas: pas,
      Top_Calma: topCalma,
      Pas_Arasi: pasArasi,
      Orta: orta,
      Hava: hava,
      Kurtaris: kurtaris,
      Dayaniklik: dayaniklik,
      Fiyat: priceBase,
      Yas: age
    });
  }

  return market;
}

export const INITIAL_TRANSFER_MARKET: RawPlayer[] = generateDeterministicTransferMarket();

export const INITIAL_FIXTURES: Omit<Fixture, 'oynandi'>[] = [
  // Hafta 1
  { id: 1, hafta: 1, evTakim: "Besiktas", depTakim: "Galatasaray" },
  { id: 2, hafta: 1, evTakim: "Fenerbahce", depTakim: "Trabzonspor" },

  // Hafta 2
  { id: 3, hafta: 2, evTakim: "Galatasaray", depTakim: "Fenerbahce" },
  { id: 4, hafta: 2, evTakim: "Trabzonspor", depTakim: "Besiktas" },

  // Hafta 3
  { id: 5, hafta: 3, evTakim: "Besiktas", depTakim: "Fenerbahce" },
  { id: 6, hafta: 3, evTakim: "Trabzonspor", depTakim: "Galatasaray" },

  // Hafta 4
  { id: 7, hafta: 4, evTakim: "Galatasaray", depTakim: "Besiktas" },
  { id: 8, hafta: 4, evTakim: "Trabzonspor", depTakim: "Fenerbahce" },

  // Hafta 5
  { id: 9, hafta: 5, evTakim: "Fenerbahce", depTakim: "Galatasaray" },
  { id: 10, hafta: 5, evTakim: "Besiktas", depTakim: "Trabzonspor" },

  // Hafta 6
  { id: 11, hafta: 6, evTakim: "Fenerbahce", depTakim: "Besiktas" },
  { id: 12, hafta: 6, evTakim: "Galatasaray", depTakim: "Trabzonspor" }
];

export const TEAM_DETAILS: { [key: string]: { ad: string; renk1: string; renk2: string; logoTxt: string; stadyum: string; prestij: number } } = {
  "Besiktas": {
    ad: "Beşiktaş JK",
    renk1: "#000000",
    renk2: "#ffffff",
    logoTxt: "🦅",
    stadyum: "Tüpraş Stadyumu",
    prestij: 88
  },
  "Galatasaray": {
    ad: "Galatasaray SK",
    renk1: "#e74c3c", // red
    renk2: "#ffcc00", // yellow
    logoTxt: "🦁",
    stadyum: "RAMS Park",
    prestij: 90
  },
  "Fenerbahce": {
    ad: "Fenerbahçe SK",
    renk1: "#003366", // blue
    renk2: "#ffcc00", // yellow
    logoTxt: "🟡",
    stadyum: "Ülker Stadyumu",
    prestij: 89
  },
  "Trabzonspor": {
    ad: "Trabzonspor",
    renk1: "#800020", // burgundy
    renk2: "#3bb9ff", // sky blue
    logoTxt: "🌊",
    stadyum: "Papara Park",
    prestij: 82
  }
};

export function generateFreshFreeAgents(count: number, existingNames: string[] = []): RawPlayer[] {
  const market: RawPlayer[] = [];
  
  function pickRandom<T>(arr: T[] | readonly T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  for (let i = 0; i < count; i++) {
    const isTurkish = Math.random() > 0.45;
    let name = isTurkish 
      ? `${pickRandom(M_FIRST_TR)} ${pickRandom(M_LAST_TR)}`
      : `${pickRandom(M_FIRST_INT)} ${pickRandom(M_LAST_INT)}`;

    // Ensure no duplicates
    let retries = 0;
    while ((existingNames.includes(name) || market.some(p => p.Ad === name)) && retries < 15) {
      name = isTurkish 
        ? `${pickRandom(M_FIRST_TR)} ${pickRandom(M_LAST_TR)}`
        : `${pickRandom(M_FIRST_INT)} ${pickRandom(M_LAST_INT)}`;
      retries++;
    }

    const mevki = pickRandom(POSITIONS);
    let rol = "af";
    if (mevki === "GK") rol = "skS";
    else if (mevki === "DC") rol = "bpdD";
    else if (mevki === "DR" || mevki === "DL") rol = "fbA";
    else if (mevki === "MC") rol = "svA";
    else if (mevki === "AMC") rol = "amA";
    else if (mevki === "AMR" || mevki === "AML") rol = "ifA";

    const tierRand = Math.random();
    let tier: 1 | 2 | 3 | 4 = 3;
    if (tierRand < 0.15) tier = 1; // 15% Wonderkids
    else if (tierRand < 0.40) tier = 2; // 25% Starters
    else if (tierRand < 0.80) tier = 3; // 40% Backups
    else tier = 4; // 20% Cheap

    let baseMin = 3;
    let baseMax = 7;
    let priceBase = 1000000;
    let age = 24;

    if (tier === 1) {
      baseMin = 14;
      baseMax = 19;
      priceBase = Math.floor(18000000 + Math.random() * 17000000);
      age = Math.floor(17 + Math.random() * 5); // 17 - 21
    } else if (tier === 2) {
      baseMin = 10;
      baseMax = 14;
      priceBase = Math.floor(7500000 + Math.random() * 8500000);
      age = Math.floor(22 + Math.random() * 8); // 22 - 29
    } else if (tier === 3) {
      baseMin = 6;
      baseMax = 10;
      priceBase = Math.floor(2000000 + Math.random() * 4000000);
      age = Math.floor(20 + Math.random() * 9); // 20 - 28
    } else {
      baseMin = 3;
      baseMax = 6;
      priceBase = Math.floor(300000 + Math.random() * 1100000);
      age = Math.floor(30 + Math.random() * 7); // 30 - 36
    }

    const attr = (isCore = false) => {
      const bonus = isCore ? 3 : 0;
      return Math.min(Math.max(Math.floor(baseMin + Math.random() * (baseMax - baseMin + 1)) + bonus, 1), 20);
    };

    const isGK = mevki === "GK";

    const sut = isGK ? 0 : attr(mevki === "ST" || mevki === "AML" || mevki === "AMR");
    const topTasma = isGK ? 1 : attr(mevki === "AMR" || mevki === "AML" || mevki === "AMC");
    const pas = isGK ? attr() : attr(mevki === "MC" || mevki === "AMC");
    const topCalma = isGK ? 0 : attr(mevki === "DC" || mevki === "DR" || mevki === "DL" || mevki === "MC");
    const pasArasi = isGK ? 0 : attr(mevki === "DC" || mevki === "MC");
    const orta = isGK ? 0 : attr(mevki === "DR" || mevki === "DL" || mevki === "AMR" || mevki === "AML");
    const hava = attr(mevki === "DC" || mevki === "ST");
    const kurtaris = isGK ? attr(true) : 0;
    const dayaniklik = attr(true);

    market.push({
      Ad: name,
      Takim: "Serbest",
      Mevki: mevki,
      Rol: rol,
      Sut: sut,
      Top_Tasma: topTasma,
      Pas: pas,
      Top_Calma: topCalma,
      Pas_Arasi: pasArasi,
      Orta: orta,
      Hava: hava,
      Kurtaris: kurtaris,
      Dayaniklik: dayaniklik,
      Fiyat: priceBase,
      Yas: age
    });
  }

  return market;
}
