// Fictional public edition. Never substitute a private database here.
;(()=>{
 const edition={
  "name": "Iris",
  "site": {
    "title": "Amber Hours",
    "layout": "editorial",
    "paper": "#f6f0e4",
    "ink": "#33231b",
    "accent": "#99431f",
    "leaf": "#635439",
    "coverLook": "amber",
    "journalLook": "wine",
    "mirrorLook": "amber",
    "shape": 0,
    "motto": "短方圆，透茶棕，偶尔一点金。",
    "note": "你上次一直喜欢到卸甲的是透明茶棕。这次把晚餐想试的金色收在一条细线上。",
    "palette": [
      [
        "琥珀",
        "#ae621d",
        "上次戴到卸甲仍然喜欢的茶色。"
      ],
      [
        "蜂蜜",
        "#ce9152",
        "把茶棕调浅一度，留给日常试色。"
      ],
      [
        "裸杏",
        "#deb39e",
        "让金线更轻的一种底色。"
      ],
      [
        "酒红",
        "#681d24",
        "你为晚餐选的深色。"
      ],
      [
        "淡金",
        "#c49a53",
        "只用在一个细节上。"
      ]
    ],
    "details": [
      [
        "透茶色",
        "amber",
        0,
        "保留清透的底色。"
      ],
      [
        "一线金",
        "gilt",
        3,
        "金线只落在无名指。"
      ],
      [
        "深酒红",
        "wine",
        0,
        "把更浓的颜色留给晚餐。"
      ]
    ],
    "designs": [
      {
        "id": "gilt",
        "cn": "茶金细边",
        "en": "Gilt Edge",
        "cat": 0,
        "tags": "茶棕 金色 细法式",
        "why": "把喜欢的茶棕和晚餐想试的金线放在一起。",
        "recipe": [
          [
            "#ae621d",
            0,
            0,
            0,
            "#c49a53"
          ],
          [
            "#ae621d",
            0,
            0,
            0,
            "#c49a53"
          ],
          [
            "#ae621d",
            0,
            0,
            0,
            "#c49a53"
          ],
          [
            "#deb39e",
            2,
            0,
            0,
            "#c49a53"
          ],
          [
            "#ae621d",
            0,
            0,
            0,
            "#c49a53"
          ]
        ]
      }
    ],
    "reports": [
      {
        "date": "色彩手记 01",
        "en": "Tea to Wine",
        "title": "从茶棕到酒红",
        "text": "这一组沿用短方圆和亮面。日常留透，晚餐加深底色，金线只落在一指。",
        "ids": [
          "amber",
          "gilt",
          "wine"
        ]
      }
    ]
  },
  "picks": [
    {
      "id": "gilt",
      "why": "你喜欢能戴很久的茶棕，也想试金色。四指照旧，给无名指留一条细金边。",
      "until": ""
    },
    {
      "id": "wine",
      "why": "为晚餐选的酒红。保留熟悉的短方圆，换一枚裸杏色金线。",
      "until": ""
    },
    {
      "id": "amber",
      "why": "回到你上次一直喜欢到卸甲的透茶色，看看整手同色的效果。",
      "until": ""
    }
  ],
  "evidence": [
    "两次实做都保留了这个长度和轮廓。",
    "你说上次的透明茶棕一直喜欢到卸甲。"
  ]
}
 dressEdition(edition.site)
 const p=window.NailProfile
 Object.assign(p,{id:'iris-demo-v1',name:edition.name,motto:edition.site.motto,note:edition.site.note,evidence:edition.evidence,seed:{},issue:edition.picks.map(x=>x.id)})
 for(const l of p.looks)l.why=edition.picks.find(x=>x.id===l.id)?.why||'色彩与线条的试搭参考。'
})()
