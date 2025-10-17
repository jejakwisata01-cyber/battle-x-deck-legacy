// src/data/character-data.js
// Database lengkap berisi data untuk semua 18 karakter, berdasarkan data terbaru.

export const characterDB = {
  qufa: {
    name: "Qufa",
    julukan: "The Choosener",
    deskripsi: "Dia adalah bagian dari THE BIG HOUSE...",
    stats: {
      HEALTH: 138000,
      ATTACK: 7650,
      DEFENSE: 3500,
      PROTECTION: 14600,
      PENETRATION: 3175,
      'Basic Attack Bonus (%)': 17.5,
      'SKILL BONUS (%)': 5
    },
    activeSkill: {
      name: "⚜️ Drone Spray Bullet",
      description: "Menyerang seluruh musuh dengan hujan peluru melalui Smart Drone.",
      effect: "Menyebabkan kerusakan sebesar 120% ATTACK + 25% dari PENETRATION ke seluruh target.",
      cooldown: 2
    },
    passiveSkill: {
      name: "💠 Echo Intuition",
      description: "Ketenangan kritis membuatnya sulit untuk dihadapi tanpa persiapan yang matang.",
      effect: "+200 DEX."
    }
  },

  cheEanai: {
    name: "Che Eanai",
    julukan: "Racoonman",
    deskripsi: "Dia adalah bagian dari THE BIG HOUSE...",
    stats: {
      HEALTH: 135000,
      ATTACK: 8500,
      DEFENSE: 4500,
      PROTECTION: 14000,
      PENETRATION: 3500,
      'Basic Attack Bonus (%)': 20,
      'SKILL BONUS (%)': 5
    },
    activeSkill: {
      name: "⚜️ Raccoon's Fury",
      description: "Melancarkan rentetan serangan cakar cepat ke satu target, menyebabkan pendarahan.",
      effect: "Menyebabkan kerusakan sebesar 150% ATK ke satu target. Target menerima efek pendarahan, kehilangan 5% HEALTH setiap giliran selama 2 giliran.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Scent of Blood",
      description: "Meningkatkan kecepatan serangan saat target mengalami pendarahan.",
      effect: "+20% Basic Attack Bonus dan +10% PENETRATION saat menyerang target yang berdarah."
    }
  },

  zanis: {
    name: "Zack Alanis Nei Ivesto Saratova",
    julukan: "ZANIS",
    deskripsi: "Dia adalah bagian dari THE BIG HOUSE...",
    stats: {
      HEALTH: 170000,
      ATTACK: 7500,
      DEFENSE: 9000,
      PROTECTION: 22000,
      PENETRATION: 2000,
      'Basic Attack Bonus (%)': 3,
      'SKILL BONUS (%)': 7
    },
    activeSkill: {
      name: "⚜️ Ironclad Retaliation",
      description: "Mengambil posisi bertahan, mengurangi kerusakan masuk dan membalas serangan dengan kuat.",
      effect: "Mengurangi kerusakan masuk sebesar 30% selama 1 giliran. Setelah menerima serangan, membalas dengan kerusakan sebesar 100% ATK.",
      cooldown: 4
    },
    passiveSkill: {
      name: "💠 Unyielding Will",
      description: "Meningkatkan DEFENSE dan PROTECTION secara signifikan saat HEALTH rendah.",
      effect: "+15% DEFENSE dan +10% PROTECTION saat HEALTH di bawah 40%."
    }
  },

  mrSparky: {
    name: "Mr.Sparky",
    julukan: "Vodka",
    deskripsi: "Dia adalah bagian dari THE BIG HOUSE...",
    stats: {
      HEALTH: 110000,
      ATTACK: 5000,
      DEFENSE: 3000,
      PROTECTION: 10000,
      PENETRATION: 4500,
      'Basic Attack Bonus (%)': 2,
      'SKILL BONUS (%)': 30
    },
    activeSkill: {
      name: "⚜️ Thunderclap Barrage",
      description: "Memanggil badai listrik yang menghantam semua musuh di area.",
      effect: "Menyebabkan kerusakan sebesar 160% ATK ke semua target.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Static Field",
      description: "Setiap serangan dasar menyebabkan kerusakan listrik tambahan.",
      effect: "Setiap Basic Attack menyebabkan 50% ATK kerusakan listrik tambahan ke target."
    }
  },

  edwardEquillar: {
    name: "Edward Equillar",
    julukan: "Night Execution",
    deskripsi: "Dia adalah keturunan dari keluarga terkenal EQUILLAR...",
    stats: {
      HEALTH: 140000,
      ATTACK: 8000,
      DEFENSE: 5000,
      PROTECTION: 15000,
      PENETRATION: 3000,
      'Basic Attack Bonus (%)': 20,
      'SKILL BONUS (%)': 8
    },
    activeSkill: {
      name: "⚜️ Twilight Blade",
      description: "Menyerang satu target dengan pedang bayangan, memberikan kerusakan dan memulihkan sebagian kecil HEALTH.",
      effect: "Menyebabkan kerusakan sebesar 130% ATK ke satu target. Memulihkan 10% HEALTH Edward.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Balanced Aura",
      description: "Meningkatkan stat serangan dan pertahanan tim di sekitarnya.",
      effect: "Meningkatkan ATK dan DEFENSE semua sekutu di sekitar sebesar 5%."
    }
  },

  richardWashington: {
    name: "Richard Washington",
    julukan: "White Man",
    deskripsi: "Membawa kebanggan menuju puncak piramid ekonomi dunia...",
    stats: {
      HEALTH: 180000,
      ATTACK: 7000,
      DEFENSE: 8000,
      PROTECTION: 20000,
      PENETRATION: 2500,
      'Basic Attack Bonus (%)': 5,
      'SKILL BONUS (%)': 5
    },
    activeSkill: {
      name: "⚜️ Economic Domination",
      description: "Mengumpulkan kekayaan dan kekuatan, meningkatkan stat ATTACK dan DEFENSE secara signifikan.",
      effect: "Meningkatkan ATTACK sebesar 20% dan DEFENSE sebesar 15% selama 2 giliran.",
      cooldown: 4
    },
    passiveSkill: {
      name: "💠 Self-Made Empire",
      description: "Setiap kali Richard menyerang atau diserang, ia mendapatkan sedikit peningkatan stat permanen.",
      effect: "Setiap kali menyerang, +10 ATTACK permanen (Maks. 9000). Setiap kali diserang, +10 DEFENSE permanen (Maks. 9000)."
    }
  },

  ladyChyms: {
    name: "Lady Chyms",
    julukan: "The Witch",
    deskripsi: "Lady Chyms adalah wanita yang terjebak antara dua pria...",
    stats: {
      HEALTH: 100000,
      ATTACK: 4000,
      DEFENSE: 2000,
      PROTECTION: 8000,
      PENETRATION: 3500,
      'Basic Attack Bonus (%)': 0,
      'SKILL BONUS (%)': 35
    },
    activeSkill: {
      name: "⚜️ Love's Embrace",
      description: "Memulihkan HEALTH semua sekutu dan memberikan efek regenerasi.",
      effect: "Memulihkan 20% HEALTH maksimal semua sekutu. Memberikan efek regenerasi, memulihkan 5% HEALTH setiap giliran selama 2 giliran.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Heartfelt Connection",
      description: "Meningkatkan efek penyembuhan yang diterima oleh sekutu di sekitarnya.",
      effect: "Sekutu di sekitar menerima 15% lebih banyak penyembuhan."
    }
  },

  mariadneTruden: {
    name: "Mariadne Truden",
    julukan: "Lala",
    deskripsi: "Wanita tomboy yang ingin pensiun menjadi tentara...",
    stats: {
      HEALTH: 125000,
      ATTACK: 9000,
      DEFENSE: 4000,
      PROTECTION: 13000,
      PENETRATION: 3800,
      'Basic Attack Bonus (%)': 22,
      'SKILL BONUS (%)': 7
    },
    activeSkill: {
      name: "⚜️ Veteran's Pierce",
      description: "Menembus pertahanan satu target dengan serangan presisi tinggi.",
      effect: "Menyebabkan kerusakan sebesar 180% ATK ke satu target. Mengabaikan 25% DEFENSE target.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Unwavering Focus",
      description: "Meningkatkan serangan kritis dan akurasi.",
      effect: "+15% (Total) PENETRATION. +500 ATK."
    }
  },

  hannaKuroyami: {
    name: "Hanna Kuroyami",
    julukan: "Onna",
    deskripsi: "Mahasiswi ini merupakan tulang punggung keluarga...",
    stats: {
      HEALTH: 115000,
      ATTACK: 4500,
      DEFENSE: 3500,
      PROTECTION: 11000,
      PENETRATION: 4000,
      'Basic Attack Bonus (%)': 3,
      'SKILL BONUS (%)': 28
    },
    activeSkill: {
      name: "⚜️ Sacrificial Shield",
      description: "Menciptakan perisai pelindung untuk sekutu terlemah, menyerap kerusakan.",
      effect: "Menciptakan perisai yang menyerap 30% HEALTH maksimal target selama 2 giliran.",
      cooldown: 4
    },
    passiveSkill: {
      name: "💠 Resilient Spirit",
      description: "Meningkatkan DEFENSE dan PROTECTION dirinya sendiri dan sekutu terdekat.",
      effect: "+10% DEFENSE dan PROTECTION untuk Hanna dan sekutu terdekat."
    }
  },

  canaria: {
    name: "Canaria",
    julukan: "Hawk Rider",
    deskripsi: "Wanita bengkel adalah kesibukan yang umum...",
    stats: {
      HEALTH: 130000,
      ATTACK: 8000,
      DEFENSE: 4000,
      PROTECTION: 16000,
      PENETRATION: 3000,
      'Basic Attack Bonus (%)': 18,
      'SKILL BONUS (%)': 9
    },
    activeSkill: {
      name: "⚜️ Motorized Assault",
      description: "Melaju cepat melintasi medan perang, menyerang semua musuh di jalurnya.",
      effect: "Menyebabkan kerusakan sebesar 160% ATK ke semua musuh. Meningkatkan DEFENSE Canaria sebesar 20% selama 1 giliran.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Precision Engineering",
      description: "Meningkatkan efisiensi skill aktif dan mengurangi cooldown.",
      effect: "Mengurangi cooldown 1 setelah 3 giliran berturut-turut melakukan basic attack. Efek ini hanya dapat aktif sekali setiap 3 giliran."
    }
  },

  miwandaHolt: {
    name: "Miwanda Holt",
    julukan: "Breads Maker",
    deskripsi: "Meskipun pembuat roti namun orang yang dia kenal...",
    stats: {
      HEALTH: 105000,
      ATTACK: 4200,
      DEFENSE: 2500,
      PROTECTION: 9000,
      PENETRATION: 3800,
      'Basic Attack Bonus (%)': 1,
      'SKILL BONUS (%)': 32
    },
    activeSkill: {
      name: "⚜️ Nourishing Bake",
      description: "Menyajikan roti lezat yang memulihkan HEALTH dan meningkatkan stat sekutu.",
      effect: "Memulihkan 15% HEALTH maksimal satu sekutu. Meningkatkan ATTACK dan DEFENSE sekutu tersebut sebesar 10% selama 2 giliran.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Sweet Secrets",
      description: "Setiap kali Miwanda menggunakan skill, dia memberikan buff tambahan secara acak kepada sekutu.",
      effect: "Setiap kali menggunakan Skill Aktif, memberikan +5% Basic Attack Bonus atau +5% SKILL BONUS kepada seluruh sekutu."
    }
  },

  amonaClarisa: {
    name: "Amona Clarisa",
    julukan: "Mindset",
    deskripsi: "Amona Clarisa adalah seorang ahli strategi dan manipulasi pikiran...",
    stats: {
      HEALTH: 120000,
      ATTACK: 4800,
      DEFENSE: 3000,
      PROTECTION: 12000,
      PENETRATION: 4200,
      'Basic Attack Bonus (%)': 2,
      'SKILL BONUS (%)': 25
    },
    activeSkill: {
      name: "⚜️ Mental Barrier",
      description: "Menciptakan perisai mental yang melindungi sekutu dari kerusakan dan efek negatif.",
      effect: "Menciptakan perisai mental yang menyerap 25% kerusakan masuk dan memberikan kekebalan terhadap 1 skill aktif musuh selama 1 giliran.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Psychic Dampening",
      description: "Mengurangi kerusakan skill yang diterima oleh sekutu di sekitarnya.",
      effect: "Sekutu di sekitar menerima 5% lebih sedikit kerusakan dari skill musuh."
    }
  },

  aylenaHolt: {
    name: "Aylena Holt",
    julukan: "Happily",
    deskripsi: "Berbeda dengan kakaknya yang menjalankan toko roti...",
    stats: {
      HEALTH: 120000,
      ATTACK: 7500,
      DEFENSE: 3500,
      PROTECTION: 12000,
      PENETRATION: 2500,
      'Basic Attack Bonus (%)': 15,
      'SKILL BONUS (%)': 10
    },
    activeSkill: {
      name: "⚜️ Joyful Melody",
      description: "Memainkan melodi ceria yang memulihkan HEALTH semua sekutu dan meningkatkan semangat mereka.",
      effect: "Memulihkan 10% HEALTH maksimal semua sekutu. Meningkatkan Basic Attack Bonus semua sekutu sebesar 10% selama 2 giliran.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Contagious Laughter",
      description: "Setiap kali Aylena menyembuhkan sekutu, ada kemungkinan kecil untuk menghilangkan satu efek negatif.",
      effect: "Setiap kali menggunakan Skill Aktif, memiliki 30% kemungkinan menghilangkan 1 efek negatif dari sekutu yang disembuhkan."
    }
  },

  fernandoBernald: {
    name: "Fernando Bernald",
    julukan: "Brebash",
    deskripsi: "Merupakan bencana jika siapapun yang berani macam-macam...",
    stats: {
      HEALTH: 160000,
      ATTACK: 8500,
      DEFENSE: 7000,
      PROTECTION: 19000,
      PENETRATION: 3000,
      'Basic Attack Bonus (%)': 4,
      'SKILL BONUS (%)': 8
    },
    activeSkill: {
      name: "⚜️ Annihilation Strike",
      description: "Melancarkan serangan tunggal yang menghancurkan, menyebabkan kerusakan besar dan mengurangi pertahanan target.",
      effect: "Menyebabkan kerusakan sebesar 200% ATK ke satu target. Mengurangi DEFENSE target sebesar 20% selama 2 giliran.",
      cooldown: 4
    },
    passiveSkill: {
      name: "💠 Ruthless Efficiency",
      description: "Meningkatkan kerusakan Basic Attack dan PENETRATION.",
      effect: "+10% Basic Attack Bonus. +5% PENETRATION."
    }
  },

  cimmy: {
    name: "Cimmy",
    julukan: "Mom",
    deskripsi: "Adalah lulusan terbaik inteljen dengan sertifikasi internasional...",
    stats: {
      HEALTH: 145000,
      ATTACK: 7800,
      DEFENSE: 5500,
      PROTECTION: 17000,
      PENETRATION: 2800,
      'Basic Attack Bonus (%)': 17,
      'SKILL BONUS (%)': 6
    },
    activeSkill: {
      name: "⚜️ Shadow Veil",
      description: "Menyembunyikan sekutu terlemah dalam bayangan, membuatnya tidak dapat ditarget dan meningkatkan DEFENSE.",
      effect: "Sekutu HEALTH terendah tidak dapat ditarget selama 1 giliran. Meningkatkan DEFENSE sekutu tersebut sebesar 20% selama 2 giliran.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Unseen Guardian",
      description: "Setiap kali sekutu menerima kerusakan, Cimmy mengalihkan serangan ke dirinya sendiri.",
      effect: "Setiap kali sekutu diserang, Cimmy menyerap 20% kerusakan serangan sekutu."
    }
  },

  saeBomi: {
    name: "Sae Bomi",
    julukan: "Lady Calm",
    deskripsi: "Salah satu pimpinan besar dari mafia internasional DELLA ARTE...",
    stats: {
      HEALTH: 110000,
      ATTACK: 5500,
      DEFENSE: 2800,
      PROTECTION: 10000,
      PENETRATION: 4000,
      'Basic Attack Bonus (%)': 4,
      'SKILL BONUS (%)': 20
    },
    activeSkill: {
      name: "⚜️ Information Broker",
      description: "Mengumpulkan informasi vital, meningkatkan semua stat Sae Bomi dan memberikan debuff kepada musuh.",
      effect: "Meningkatkan semua Base Stat Sae Bomi sebesar 10% selama 2 giliran. Mengurangi DEFENSE dan ATTACK semua musuh sebesar 5% selama 1 giliran.",
      cooldown: 4
    },
    passiveSkill: {
      name: "💠 Whispers of the Underworld",
      description: "Setiap kali musuh menggunakan skill, Sae Bomi memiliki kemungkinan untuk mendapatkan peningkatan stat sementara.",
      effect: "Setiap kali musuh menggunakan skill, memiliki 20% kemungkinan untuk mendapatkan +5% ATK atau +5% DEFENSE selama 1 giliran."
    }
  },

  egga: {
    name: "Egga",
    julukan: "Taxman",
    deskripsi: "Pensiunan dari dunia bawah dan pensiunan dari pemerintahan...",
    stats: {
      HEALTH: 175000,
      ATTACK: 7000,
      DEFENSE: 7500,
      PROTECTION: 23000,
      PENETRATION: 1800,
      'Basic Attack Bonus (%)': 2,
      'SKILL BONUS (%)': 9
    },
    activeSkill: {
      name: "⚜️ Dual Allegiance",
      description: "Beralih secara acak (peluang 50%) antara mode 'Collector' (DPS) dan 'Guardian' (SUPPORT PROTECTION).",
      effect: "Mode Collector: Meningkatkan ATTACK sebesar 20% dan PENETRATION sebesar 10% selama 2 giliran. Mode Guardian: Meningkatkan DEFENSE sebesar 20% dan PROTECTION sebesar 10% selama 2 giliran.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Street Smarts",
      description: "Meningkatkan serangan dan memberikan kerusakan tambahan sesaat.",
      effect: "Pada giliran berikutnya setelah menggunakan Dual Allegiance, Basic Attack berikutnya menyebabkan +50% ATK tambahan."
    }
  },

  leeGatz: {
    name: "Lee Gatz",
    julukan: "Inspector",
    deskripsi: "Lee Gatz adalah seorang inspektur yang teliti dan cerdas...",
    stats: {
      HEALTH: 130000,
      ATTACK: 7600,
      DEFENSE: 4800,
      PROTECTION: 15000,
      PENETRATION: 3200,
      'Basic Attack Bonus (%)': 16,
      'SKILL BONUS (%)': 7
    },
    activeSkill: {
      name: "⚜️ Weakness Exposure",
      description: "Menganalisis satu musuh, mengungkap kelemahan mereka dan mengurangi DEFENSE mereka.",
      effect: "Mengurangi DEFENSE satu target sebesar 25% selama 2 giliran. Meningkatkan kerusakan yang diterima target dari semua sumber sebesar 10% selama 2 giliran.",
      cooldown: 3
    },
    passiveSkill: {
      name: "💠 Keen Observation",
      description: "Setiap Basic Attack memiliki kemungkinan untuk mengurangi ATTACK musuh.",
      effect: "Setiap Basic Attack memiliki 20% kemungkinan mengurangi ATTACK target sebesar 5% selama 1 giliran."
    }
  }
};