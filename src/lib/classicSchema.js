// Schéma des réglages BotFarm classique, repris du site NotosApp d'origine.
// Généré automatiquement : ne pas modifier à la main.
export const CLASSIC_SECTIONS = [
  {
    "id": "guildfest",
    "titleKey": "form.guildfest",
    "title": "GuildFest",
    "bulkLabel": "GuildFest",
    "icon": "trophy",
    "enabledField": "guildFestAuto",
    "fields": [
      {
        "type": "num",
        "label": "Minimum de points par quête (Guilde)",
        "field": "minPointsParQuete"
      },
      {
        "type": "note",
        "text": "Attention : avec un quota supérieur à 140, le bot peut avoir du mal à trouver des quêtes disponibles."
      },
      {
        "type": "group",
        "children": [
          {
            "type": "num",
            "half": true,
            "label": "Min. Solo 120%",
            "field": "minPointsParQueteSolo120"
          },
          {
            "type": "num",
            "half": true,
            "label": "Min. Solo 200%",
            "field": "minPointsParQueteSolo200"
          }
        ]
      },
      {
        "type": "switch",
        "label": "Acheter la quête payante",
        "field": "acheterQuetePayante"
      },
      {
        "type": "switch",
        "label": "Envoyer message à un joueur quand le bot prend une quête GF",
        "field": "mToMailPlayer"
      },
      {
        "type": "txt",
        "label": "Pseudo exact du compte",
        "field": "mMailPlayerName",
        "when": [
          "mToMailPlayer",
          "Oui"
        ]
      },
      {
        "type": "guildfestQuests",
        "label": "Quêtes à effectuer auto"
      },
      {
        "type": "switch",
        "label": "Le bot doit il supprimer les quêtes ? (R4 requis)",
        "field": "supprimerQuetes"
      },
      {
        "type": "num",
        "label": "Nombre de point minimum par quêtes",
        "field": "nombrePointMinQuetes",
        "when": [
          "supprimerQuetes",
          "Oui"
        ]
      },
      {
        "type": "switch",
        "label": "Trier les quêtes Solo ?",
        "field": "supprimerQuetesSolo"
      },
      {
        "type": "soloQuestGrid",
        "when": [
          "supprimerQuetesSolo",
          "Oui"
        ]
      },
      {
        "type": "switch",
        "label": "Quêtes solo en priorité",
        "field": "gfSoloFirst"
      },
      {
        "type": "switch",
        "label": "Récupérer récompenses (aléatoire)",
        "field": "gfCollectRewards"
      },
      {
        "type": "guildfestHint"
      }
    ]
  },
  {
    "id": "construction",
    "titleKey": "form.construction",
    "title": "Construction",
    "bulkLabel": "Construction",
    "icon": "construct",
    "enabledField": "buildAutoEnabled",
    "fields": [
      {
        "type": "switch",
        "label": "Construire par niveau le plus bas ?",
        "field": "buildByLowestLevel"
      },
      {
        "type": "switch",
        "label": "Ignorer la cible buildspam ?",
        "field": "buildIgnoreSpamTarget"
      },
      {
        "type": "switch",
        "label": "Utiliser la seconde file de construction ?",
        "field": "buildSecondQueue"
      },
      {
        "type": "switch",
        "label": "Seconde file pour le buildspam uniquement ?",
        "field": "buildSecondQueueSpamOnly",
        "when": [
          "buildSecondQueue",
          "Oui"
        ]
      },
      {
        "type": "pick",
        "label": "Niveau global souhaité",
        "field": "buildMaxLevel",
        "options": [
          {
            "label": "20",
            "value": 20
          },
          {
            "label": "21",
            "value": 21
          },
          {
            "label": "22",
            "value": 22
          },
          {
            "label": "23",
            "value": 23
          },
          {
            "label": "24",
            "value": 24
          },
          {
            "label": "25",
            "value": 25
          },
          {
            "label": "26",
            "value": 26
          },
          {
            "label": "27",
            "value": 27
          },
          {
            "label": "28",
            "value": 28
          },
          {
            "label": "29",
            "value": 29
          },
          {
            "label": "30",
            "value": 30
          }
        ]
      }
    ]
  },
  {
    "id": "exchange",
    "titleKey": "form.exchangeExtravaganza",
    "title": "Exchange Extravaganza",
    "bulkLabel": "Exchange Extravaganza",
    "icon": "swap",
    "enabledField": "exchangeEnabled",
    "fields": [
      {
        "type": "switch",
        "label": "Sélection auto des items",
        "field": "exchangeAutoItemSelect"
      },
      {
        "type": "group",
        "when": [
          "exchangeAutoItemSelect",
          "Oui"
        ],
        "children": [
          {
            "type": "switch",
            "half": true,
            "label": "Tapis volant",
            "field": "exchangeAutoSelectCarpet"
          },
          {
            "type": "switch",
            "half": true,
            "label": "Bottes de vol",
            "field": "exchangeAutoSelectBoots"
          }
        ]
      },
      {
        "type": "switch",
        "label": "Trier les quêtes d'extravagance",
        "field": "exchangeFilterMissions"
      },
      {
        "type": "exchangeMissions",
        "field": "exchangeMissionFilter",
        "label": "Quêtes à prioriser",
        "disclaimer": "Le bot triera les quêtes par points minimum mais ne les effectuera pas automatiquement.",
        "when": [
          "exchangeFilterMissions",
          "Oui"
        ]
      }
    ]
  },
  {
    "id": "chaos",
    "titleKey": "form.chaosArena",
    "title": "Chaos Arena",
    "bulkLabel": "Chaos Arena",
    "icon": "flame",
    "enabledField": "chaosAutoJoinArena",
    "fields": [
      {
        "type": "switch",
        "label": "Compléter automatiquement les missions",
        "field": "chaosAutoCompleteMissions"
      },
      {
        "type": "sub",
        "label": "Missions de récolte",
        "when": [
          "chaosAutoCompleteMissions",
          "Oui"
        ]
      },
      {
        "type": "group",
        "when": [
          "chaosAutoCompleteMissions",
          "Oui"
        ],
        "children": [
          {
            "type": "switch",
            "half": true,
            "label": "Récolte Lvl 3+",
            "field": "chaosGatherLV3Above"
          },
          {
            "type": "switch",
            "half": true,
            "label": "Récolte Lvl 4+",
            "field": "chaosGatherLV4Above"
          },
          {
            "type": "switch",
            "half": true,
            "label": "Récolte Lvl 5",
            "field": "chaosGatherLV5Above"
          }
        ]
      },
      {
        "type": "sub",
        "label": "Missions de chasse",
        "when": [
          "chaosAutoCompleteMissions",
          "Oui"
        ]
      },
      {
        "type": "group",
        "when": [
          "chaosAutoCompleteMissions",
          "Oui"
        ],
        "children": [
          {
            "type": "switch",
            "half": true,
            "label": "Chasse Lvl 3+",
            "field": "chaosHuntLV3Above"
          },
          {
            "type": "switch",
            "half": true,
            "label": "Chasse Lvl 4+",
            "field": "chaosHuntLV4Above"
          },
          {
            "type": "switch",
            "half": true,
            "label": "Chasse Lvl 5",
            "field": "chaosHuntLV5Above"
          }
        ]
      }
    ]
  },
  {
    "id": "navire",
    "titleKey": "form.cargoShip",
    "title": "Navire de charge",
    "bulkLabel": "Navire de charge",
    "icon": "storefront",
    "enabledField": "transactionsAuto",
    "fields": [
      {
        "type": "chips",
        "label": "Navire de charges",
        "field": "navireDeCharges",
        "options": [
          "Utiliser les ressources du sac",
          "Échanger blé",
          "Échanger pierre",
          "Échanger bois",
          "Échanger minerais",
          "Echanger or"
        ],
        "icon": "gather"
      },
      {
        "type": "chips",
        "label": "Éléments à ne pas acheter dans le bateau",
        "field": "elementsNePasAcheter",
        "options": [
          "Anima",
          "Blé",
          "Bois",
          "Pierre",
          "Minerais",
          "Or",
          "Accel",
          "Lunite"
        ],
        "icon": "gather"
      }
    ]
  },
  {
    "id": "chasse",
    "titleKey": "form.monsterHunt",
    "title": "Chasse aux monstres",
    "bulkLabel": "Divers",
    "icon": "bug",
    "enabledField": "monsterHuntEnabled",
    "fields": [
      {
        "type": "pick",
        "label": "Type de chasse",
        "field": "monsterHuntType",
        "options": [
          {
            "label": "Normal",
            "value": "normal"
          },
          {
            "label": "Realms (Mirage)",
            "value": "realms"
          }
        ]
      },
      {
        "type": "chips",
        "label": "Niveaux de monstres à chasser",
        "field": "monsterHuntLevels",
        "options": [
          "Lvl 1",
          "Lvl 2",
          "Lvl 3",
          "Lvl 4",
          "Lvl 5"
        ],
        "when": [
          "monsterHuntType",
          "normal"
        ]
      },
      {
        "type": "pick",
        "label": "Mode de chasse",
        "field": "monsterHuntMode",
        "options": [
          {
            "label": "Tout",
            "value": "tout"
          },
          {
            "label": "Vie pleine",
            "value": "vie_pleine"
          },
          {
            "label": "Vie basse",
            "value": "vie_basse"
          },
          {
            "label": "Vol",
            "value": "vol"
          }
        ],
        "when": [
          "monsterHuntType",
          "normal"
        ]
      },
      {
        "type": "sub",
        "label": "Options avancées",
        "when": [
          "monsterHuntType",
          "normal"
        ]
      },
      {
        "type": "switch",
        "label": "Utiliser la compétence sabrecroc",
        "field": "monsterHuntSaberfang",
        "when": [
          "monsterHuntType",
          "normal"
        ]
      },
      {
        "type": "switch",
        "label": "Eviter les conflits",
        "field": "monsterHuntAvoidConflict",
        "when": [
          "monsterHuntType",
          "normal"
        ]
      },
      {
        "type": "switch",
        "label": "Eviter les conflits dans la guilde",
        "field": "monsterHuntAvoidGuildConflict",
        "when": [
          "monsterHuntType",
          "normal"
        ]
      },
      {
        "type": "switch",
        "label": "Utiliser les items d'énergie",
        "field": "monsterHuntUseEnergyItems",
        "when": [
          "monsterHuntType",
          "normal"
        ]
      },
      {
        "type": "switch",
        "label": "Utiliser les bottes lors du vol",
        "field": "monsterHuntUseBoots",
        "when": [
          "monsterHuntType",
          "normal"
        ]
      },
      {
        "type": "switch",
        "label": "Poster dans le chat de guilde",
        "field": "monsterHuntSendToChat",
        "when": [
          "monsterHuntType",
          "normal"
        ]
      },
      {
        "type": "switch",
        "label": "Utiliser énergie",
        "field": "realmHuntUseEnergy",
        "when": [
          "monsterHuntType",
          "realms"
        ]
      },
      {
        "type": "pick",
        "label": "Nombre de chasses par jour",
        "field": "realmHuntCount",
        "options": [
          {
            "label": "1",
            "value": "1"
          },
          {
            "label": "2",
            "value": "2"
          },
          {
            "label": "3",
            "value": "3"
          },
          {
            "label": "4",
            "value": "4"
          },
          {
            "label": "5",
            "value": "5"
          },
          {
            "label": "6",
            "value": "6"
          },
          {
            "label": "7",
            "value": "7"
          },
          {
            "label": "8",
            "value": "8"
          },
          {
            "label": "9",
            "value": "9"
          },
          {
            "label": "10",
            "value": "10"
          },
          {
            "label": "11",
            "value": "11"
          },
          {
            "label": "12",
            "value": "12"
          },
          {
            "label": "13",
            "value": "13"
          },
          {
            "label": "14",
            "value": "14"
          },
          {
            "label": "15",
            "value": "15"
          },
          {
            "label": "16",
            "value": "16"
          },
          {
            "label": "17",
            "value": "17"
          },
          {
            "label": "18",
            "value": "18"
          },
          {
            "label": "19",
            "value": "19"
          },
          {
            "label": "20",
            "value": "20"
          }
        ],
        "when": [
          "monsterHuntType",
          "realms"
        ]
      }
    ]
  },
  {
    "id": "divers",
    "titleKey": "form.miscellaneous",
    "title": "Divers",
    "bulkLabel": "Divers",
    "icon": "options",
    "fields": [
      {
        "type": "chips",
        "label": "Quelles options souhaitez vous ?",
        "field": "optionsSouhaitees",
        "options": [
          "Ouverture de coffre auto",
          "Journal d'aventure auto"
        ]
      },
      {
        "type": "pick",
        "label": "Temps de reconnexion du bot",
        "field": "tempsReconnexion",
        "options": [
          {
            "label": "1mn",
            "value": "1mn"
          },
          {
            "label": "5mn",
            "value": "5mn"
          },
          {
            "label": "10mn",
            "value": "10mn"
          },
          {
            "label": "15mn",
            "value": "15mn"
          },
          {
            "label": "25mn",
            "value": "25mn"
          },
          {
            "label": "30mn",
            "value": "30mn"
          },
          {
            "label": "40mn",
            "value": "40mn"
          },
          {
            "label": "50mn",
            "value": "50mn"
          },
          {
            "label": "60mn",
            "value": "60mn"
          }
        ]
      },
      {
        "type": "chips",
        "label": "Contre espionnage",
        "field": "contreEspionnage",
        "options": [
          "Toujours actif",
          "Utiliser les plus longs d'abord"
        ]
      },
      {
        "type": "chips",
        "label": "Bouclier",
        "field": "bouclier",
        "options": [
          "Toujours actif",
          "S'active quand est rallier",
          "S'active quand est attaqué (non conseiller)",
          "S'active quand espionné",
          "Utiliser les plus longs d'abord"
        ]
      },
      {
        "type": "pick",
        "label": "Bouclier préféré",
        "field": "preferredShield",
        "options": [
          {
            "label": "Auto (plus court)",
            "value": -1
          },
          {
            "label": "4h",
            "value": 0
          },
          {
            "label": "8h",
            "value": 1
          },
          {
            "label": "12h",
            "value": 6
          },
          {
            "label": "24h",
            "value": 2
          },
          {
            "label": "3j",
            "value": 3
          },
          {
            "label": "7j",
            "value": 4
          },
          {
            "label": "14j",
            "value": 5
          }
        ]
      },
      {
        "type": "switch",
        "label": "Ressusciter chef",
        "field": "reviveDeadLeader"
      },
      {
        "type": "switch",
        "label": "Rejoindre l'épreuve de guilde ?",
        "field": "joinShowdown"
      },
      {
        "type": "switch",
        "label": "Récolter les enveloppes de guilde",
        "field": "autoFortunePackets"
      },
      {
        "type": "sub",
        "label": "Prison"
      },
      {
        "type": "switch",
        "label": "Ne pas mettre de bouclier si prisonnier",
        "field": "prisonDontShieldWithPrisoner"
      },
      {
        "type": "switch",
        "label": "Exécuter les prisonniers automatiquement",
        "field": "prisonAutoExecute"
      },
      {
        "type": "sub",
        "label": "Rappel des troupes (récolte)"
      },
      {
        "type": "switch",
        "label": "Rappeler les troupes quand attaqué",
        "field": "recallGatherTroopsWhenUnderAttack"
      },
      {
        "type": "switch",
        "label": "Rappeler les troupes quand espionné",
        "field": "recallGatherTroopsWhenScouted"
      },
      {
        "type": "switch",
        "label": "Rappeler les troupes en cas de conflit",
        "field": "recallGatherTroopsOnConflict"
      },
      {
        "type": "num",
        "label": "Attente avant de récolter à nouveau (min)",
        "field": "regatherWaitTime",
        "def": 30
      }
    ]
  },
  {
    "id": "heroStages",
    "titleKey": "form.heroStages",
    "title": "Hero Stages",
    "bulkLabel": null,
    "icon": "person",
    "enabledField": "heroStagesEnabled",
    "fields": [
      {
        "type": "sub",
        "label": "Options de base"
      },
      {
        "type": "group",
        "children": [
          {
            "type": "switch",
            "half": true,
            "label": "Recruter nouveaux héros",
            "field": "autoHireHeros"
          },
          {
            "type": "switch",
            "half": true,
            "label": "Améliorer les héros",
            "field": "autoUpgradeHeros"
          },
          {
            "type": "switch",
            "half": true,
            "label": "Utiliser matériaux d'XP",
            "field": "useLevelUpItems"
          }
        ]
      },
      {
        "type": "sub",
        "label": "Configuration du chapitre",
        "disabled": true
      },
      {
        "type": "pick",
        "label": "Type de stage",
        "field": "seqAttackStageType",
        "options": [
          {
            "label": "Normal",
            "value": "0"
          },
          {
            "label": "Elite",
            "value": "1"
          }
        ],
        "disabled": true
      },
      {
        "type": "switch",
        "label": "Activer mode x10 (⚠️ Minimum 100 BRA requis)",
        "field": "quickFightStage",
        "disabled": true
      },
      {
        "type": "sub",
        "label": "Options supplémentaires",
        "disabled": true
      },
      {
        "type": "switch",
        "label": "Utiliser les BRA (Braveheart)",
        "field": "useBraveheartItems",
        "disabled": true
      },
      {
        "type": "switch",
        "label": "Mettre les héros en gold en priorité",
        "field": "heroPriorityMode",
        "disabled": true
      }
    ]
  },
  {
    "id": "research",
    "titleKey": "form.research",
    "title": "Recherche",
    "bulkLabel": "Recherche",
    "icon": "flask",
    "enabledField": "researchEnabled",
    "fields": [
      {
        "type": "research",
        "label": "Arbres de recherche à automatiser"
      },
      {
        "type": "switch",
        "label": "Utiliser les technolabes",
        "field": "useTechnolabes"
      },
      {
        "type": "num",
        "label": "Puissance techno minimum",
        "field": "minTechnoMight",
        "when": [
          "useTechnolabes",
          "Oui"
        ]
      }
    ]
  },
  {
    "id": "boost",
    "titleKey": "form.territoryBoost",
    "title": "Boost territoire",
    "bulkLabel": "Boost territoire",
    "icon": "flash",
    "enabledField": "boostsEnabled",
    "fields": [
      {
        "type": "group",
        "children": [
          {
            "type": "flag",
            "half": true,
            "label": "Bois",
            "field": "boostWood"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Pierre",
            "field": "boostStone"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Nourriture",
            "field": "boostFood"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Minerais",
            "field": "boostOre"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Or",
            "field": "boostGold"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Récolte",
            "field": "boostGather"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Réduction d'entretiens",
            "field": "boostUnkeep"
          }
        ]
      }
    ]
  },
  {
    "id": "labyrinthe",
    "titleKey": "form.labyrinth",
    "title": "Labyrinthe",
    "bulkLabel": "Labyrinthe",
    "icon": "map",
    "enabledField": "labAttack",
    "fields": [
      {
        "type": "switch",
        "label": "Uniquement l'utilisation gratuite ?",
        "field": "labOnlyFree"
      },
      {
        "type": "flag",
        "label": "Utiliser la monnaie en stock",
        "field": "labUseCurrency",
        "when": [
          "labOnlyFree",
          "Non"
        ]
      }
    ]
  },
  {
    "id": "royaume",
    "titleKey": "form.powerKingdom",
    "title": "Royaume du pouvoir",
    "bulkLabel": "Royaume du pouvoir",
    "icon": "planet",
    "enabledField": "tycAttack",
    "fields": [
      {
        "type": "switch",
        "label": "Uniquement l'utilisation gratuite ?",
        "field": "tycOnlyFree"
      },
      {
        "type": "flag",
        "label": "Utiliser la monnaie en stock",
        "field": "tycUseCurrency",
        "when": [
          "tycOnlyFree",
          "Non"
        ]
      }
    ]
  },
  {
    "id": "speedups",
    "titleKey": "form.speedups",
    "title": "Accélérateur",
    "bulkLabel": "Accélérateur",
    "icon": "rocket",
    "enabledField": "speedupsEnabled",
    "fields": [
      {
        "type": "group",
        "children": [
          {
            "type": "flag",
            "half": true,
            "label": "Bâtiment",
            "field": "suBuilding"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Armée",
            "field": "suArmy"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Recherche",
            "field": "suResearch"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Soins",
            "field": "suHealing"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Pacte",
            "field": "suPact"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Équipement lumineux",
            "field": "suLunarGear"
          }
        ]
      },
      {
        "type": "flag",
        "label": "Attendre 30 aides ?",
        "field": "wait30Helps"
      }
    ]
  },
  {
    "id": "gemmes",
    "titleKey": "form.gems",
    "title": "Gemmes",
    "bulkLabel": "Gemmes",
    "icon": "diamond",
    "enabledField": "gemsEnabled",
    "fields": [
      {
        "type": "group",
        "children": [
          {
            "type": "flag",
            "half": true,
            "label": "Bouclier (8h)",
            "field": "gemShield8h"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Réduction d'entretiens",
            "field": "gemUnkeep"
          },
          {
            "type": "flag",
            "half": true,
            "label": "Retirer armée",
            "field": "gemWithdrawSquad"
          }
        ]
      }
    ]
  },
  {
    "id": "armeSoins",
    "titleKey": "form.armyHealing",
    "title": "Armé & soins",
    "bulkLabel": "Armé & soins",
    "icon": "medkit",
    "enabledField": "armeSoins",
    "fields": [
      {
        "type": "chips",
        "label": "Si entrainement automatique",
        "field": "entrainementAuto",
        "options": [
          "Infanterie t1",
          "Infanterie t2",
          "Infanterie t3",
          "Infanterie t4",
          "Archer t1",
          "Archer t2",
          "Archer t3",
          "Archer t4",
          "Cavalerie t1",
          "Cavalerie t2",
          "Cavalerie t3",
          "Cavalerie t4",
          "Siege t1",
          "Siege t2",
          "Siege t3",
          "Siege t4"
        ],
        "icon": "troop"
      },
      {
        "type": "chips",
        "label": "Autres",
        "field": "autres",
        "options": [
          "Soin infirmerie",
          "Soin Sanctuaire",
          "Épreuve du feu",
          "Escarmouche"
        ]
      }
    ]
  },
  {
    "id": "quetes",
    "titleKey": "form.quests",
    "title": "Quêtes (velins)",
    "bulkLabel": "Quêtes (velins)",
    "icon": "ribbon",
    "fields": [
      {
        "type": "chips",
        "label": "Ouvrir Quête Admin/guilde auto ?",
        "field": "ouvrirQueteAdminAuto",
        "options": [
          "Admin",
          "Guilde"
        ]
      },
      {
        "type": "num",
        "label": "Quantité à garder",
        "field": "quantiteAGarder"
      }
    ]
  },
  {
    "id": "nids",
    "titleKey": "form.darkNests",
    "title": "Sombre Nids",
    "bulkLabel": "Sombre Nids",
    "icon": "skull",
    "enabledField": "rejoindreSombreNids",
    "fields": [
      {
        "type": "chips",
        "label": "Sombre nid",
        "field": "sombreNidOptions",
        "options": [
          "Rejoindre avec 1 troupe",
          "Laisser un emplacement vide",
          "Rejoindre avec full troupes",
          "Transmutation des essences auto"
        ]
      },
      {
        "type": "chips",
        "label": "Niveau des sombres nids à rejoindre",
        "field": "niveauSombreNids",
        "options": [
          "1",
          "2",
          "3",
          "4",
          "5",
          "6"
        ]
      },
      {
        "type": "num",
        "label": "Nombre max de marches simultané",
        "field": "maxMarchesSimultane"
      }
    ]
  },
  {
    "id": "recolte",
    "titleKey": "form.harvest",
    "title": "Récolte",
    "bulkLabel": "Récolte",
    "icon": "leaf",
    "fields": [
      {
        "type": "pick",
        "label": "Récolte automatique ?",
        "field": "recolteAuto",
        "options": [
          {
            "label": "Non",
            "value": "Non"
          },
          {
            "label": "Oui [normal]",
            "value": "Oui [normal]"
          },
          {
            "label": "Oui [Royaume mirage]",
            "value": "Oui [Royaume mirage]"
          }
        ]
      },
      {
        "type": "num",
        "label": "[normal] Nombre de marches",
        "field": "normalNombreMarches",
        "when": [
          "recolteAuto",
          "Oui [normal]"
        ]
      },
      {
        "type": "chips",
        "label": "[normal] Farm de ressources Auto",
        "field": "normalFarmRessources",
        "options": [
          "Blé",
          "Bois",
          "Pierre",
          "Minerais",
          "Or",
          "Gemmes"
        ],
        "icon": "gather",
        "when": [
          "recolteAuto",
          "Oui [normal]"
        ]
      },
      {
        "type": "chips",
        "label": "Niveau des cases ressources",
        "field": "niveauCasesRessources",
        "options": [
          "LVL 1",
          "LVL 2",
          "LVL 3",
          "LVL 4",
          "LVL 5",
          "LVL 6"
        ],
        "when": [
          "recolteAuto",
          "Oui [normal]"
        ]
      },
      {
        "type": "chips",
        "label": "[REALMS] Farm de ressources",
        "field": "realmsFarmRessources",
        "options": [
          "Blé",
          "Bois",
          "Pierre",
          "Minerais",
          "Or",
          "Lunites"
        ],
        "icon": "gather",
        "when": [
          "recolteAuto",
          "Oui [Royaume mirage]"
        ]
      },
      {
        "type": "switch",
        "label": "[REALMS] Garder une armée en réserve ?",
        "field": "realmsLeaveSpareArmy",
        "when": [
          "recolteAuto",
          "Oui [Royaume mirage]"
        ]
      },
      {
        "type": "num",
        "label": "[REALMS] Nombre d'armées en réserve",
        "field": "realmsSpareArmyAmount"
      },
      {
        "type": "switch",
        "label": "[REALMS] Utiliser troupes haut niveau ?",
        "field": "realmsHighTier",
        "when": [
          "recolteAuto",
          "Oui [Royaume mirage]"
        ]
      }
    ]
  },
  {
    "id": "envoi",
    "titleKey": "form.autoSendResources",
    "title": "Envoi de Ressources",
    "bulkLabel": "Envoi de Ressources",
    "icon": "send",
    "enabledField": "envoieRessourcesAuto",
    "fields": [
      {
        "type": "txt",
        "label": "Pseudo exact du compte en jeu",
        "field": "pseudoExactCompte"
      },
      {
        "type": "num",
        "label": "Quantité minimale avant envoi",
        "field": "quantiteMinAvantEnvoi"
      },
      {
        "type": "num",
        "label": "Quantité minimale avant envoi (blé)",
        "field": "quantiteMinAvantEnvoiBle"
      },
      {
        "type": "chips",
        "label": "Ressources à envoyer",
        "field": "ressourcesAEnvoyer",
        "options": [
          "Blé",
          "Bois",
          "Pierre",
          "Minerais",
          "Or"
        ],
        "icon": "gather"
      }
    ]
  },
  {
    "id": "familier",
    "titleKey": "form.familiars",
    "title": "Familier",
    "bulkLabel": "Familier",
    "icon": "paw",
    "enabledField": "ameliorationFamilier",
    "fields": [
      {
        "type": "chips",
        "label": "Fusion pacte",
        "field": "fusionPacte",
        "options": [
          "1A",
          "1B",
          "2A",
          "2B",
          "3",
          "4"
        ]
      },
      {
        "type": "switch",
        "label": "Ouvrir pacte automatiquement ?",
        "field": "ouvrirPacteAuto"
      },
      {
        "type": "sub",
        "label": "Améliorations Monstres"
      },
      {
        "type": "pets"
      }
    ]
  },
  {
    "id": "colisee",
    "titleKey": "form.coliseum",
    "title": "Arène",
    "bulkLabel": "Arène",
    "icon": "shield",
    "enabledField": "areneEnabled",
    "fields": [
      {
        "type": "switch",
        "label": "Collecter les gemmes automatiquement ?",
        "field": "areneCollectGems"
      },
      {
        "type": "switch",
        "label": "Acheter des tentatives supplémentaires ?",
        "field": "areneBuyAttempts"
      },
      {
        "type": "pick",
        "label": "Nombre de tentatives à acheter",
        "field": "areneAttemptsNumber",
        "options": [
          {
            "label": "0",
            "value": 0
          },
          {
            "label": "1",
            "value": 1
          },
          {
            "label": "2",
            "value": 2
          },
          {
            "label": "3",
            "value": 3
          },
          {
            "label": "4",
            "value": 4
          },
          {
            "label": "5",
            "value": 5
          }
        ],
        "when": [
          "areneBuyAttempts",
          "Oui"
        ]
      },
      {
        "type": "switch",
        "label": "Attaquer les membres de guilde ?",
        "field": "areneAttackGuildmates"
      }
    ]
  },
  {
    "id": "equipement",
    "titleKey": "form.equipment",
    "title": "Équipement",
    "bulkLabel": null,
    "icon": "shield",
    "fields": [
      {
        "type": "note",
        "text": "Cette option n'est pas automatique. Demandez à votre vendeur d'activer cette fonctionnalité.",
        "noteType": "warning"
      },
      {
        "type": "gearPicker",
        "label": "Stuff par défaut",
        "field": "stuffParDefaut",
        "placeholder": "-- Aucun --"
      }
    ]
  },
  {
    "id": "experimental",
    "titleKey": "form.experimental",
    "title": "Expérimental",
    "bulkLabel": "Expérimental",
    "icon": "flask",
    "enabledField": "transformersFarmEnabled",
    "fields": [
      {
        "type": "note",
        "noteType": "info",
        "text": "Activer lance le farm de l'event Transformers : alchimie, recherche, aide, missions et attaque des nids."
      },
      {
        "type": "switch",
        "label": "Rentrer automatiquement dans l'arène ?",
        "field": "transformersAutoEnter"
      },
      {
        "type": "num",
        "label": "Niveau maximum des nids",
        "field": "transformersMaxNestLevel",
        "def": 60,
        "min": 32,
        "max": 60
      },
      {
        "type": "num",
        "label": "% de perte maximum accepté",
        "field": "transformersMaxLossPercent",
        "def": 30,
        "min": 10,
        "max": 100
      }
    ]
  }
];
