export const BF2_AWARD_MAP = {
  // Badges (type 0 = uses snapshot level 1-3)
  kcb: Array.of(1031406, 0),
  pcb: Array.of(1031619, 0),
  Acb: Array.of(1031119, 0),
  Atcb: Array.of(1031120, 0),
  Sncb: Array.of(1031109, 0),
  Socb: Array.of(1031115, 0),
  Sucb: Array.of(1031121, 0),
  Ecb: Array.of(1031105, 0),
  Mcb: Array.of(1031113, 0),
  Eob: Array.of(1032415, 0),
  Fab: Array.of(1190601, 0),
  Eb: Array.of(1190507, 0),
  Rb: Array.of(1191819, 0),
  Cb: Array.of(1190304, 0),
  Ab: Array.of(1220118, 0),
  Tb: Array.of(1222016, 0),
  Hb: Array.of(1220803, 0),
  Avb: Array.of(1220122, 0),
  adb: Array.of(1220104, 0),
  Swb: Array.of(1031923, 0),

  // Ribbons (type 1 = level 1)
  Car: Array.of(3240301, 1),
  Mur: Array.of(3211305, 1),
  Ior: Array.of(3150914, 1),
  Sor: Array.of(3151920, 1),
  Dsr: Array.of(3190409, 1),
  Wcr: Array.of(3242303, 1),
  Vur: Array.of(3212201, 1),
  Lmr: Array.of(3241213, 1),
  Csr: Array.of(3190318, 1),
  Arr: Array.of(3190118, 1),
  Aer: Array.of(3190105, 1),
  Hsr: Array.of(3190803, 1),
  Adr: Array.of(3040109, 1),
  Gdr: Array.of(3040718, 1),
  Ar: Array.of(3240102, 1),
  gcr: Array.of(3240703, 1),
  Msr: Array.of(3191305, 1),
  Fsr: Array.of(3190605, 1),
  Nas: Array.of(3271401, 1),

  // Medals
  erg: Array.of(2051907, 1),
  ers: Array.of(2051919, 1),
  erb: Array.of(2051902, 1),
  ph: Array.of(2191608, 1),
  Msm: Array.of(2191319, 1),
  Cam: Array.of(2190303, 1),
  Acm: Array.of(2190309, 1),
  Arm: Array.of(2190318, 1),
  Hcm: Array.of(2190308, 1),
  gcm: Array.of(2190703, 1),
  Cim: Array.of(2020903, 1),
  Mim: Array.of(2020913, 1),
  Sim: Array.of(2020919, 1),
  Mvm: Array.of(2021322, 1),
  Dsm: Array.of(2020419, 1),
  Ncm: Array.of(2021403, 1),
  Gsm: Array.of(2020719, 1),
  pmm: Array.of(2021613, 1),
  Eum: Array.of(2270521, 1),
};

export const BF2_XPACK_AWARD_MAP = {
  X1Acb: Array.of(1261119, 0),
  X1Atcb: Array.of(1261120, 0),
  X1Sncb: Array.of(1261109, 0),
  X1Socb: Array.of(1261115, 0),
  X1Sucb: Array.of(1261121, 0),
  X1Ecb: Array.of(1261105, 0),
  X1Mcb: Array.of(1261113, 0),
  X1fbb: Array.of(1260602, 0),
  X1ghb: Array.of(1260708, 0),
  X1zlb: Array.of(1262612, 0),
  X1Nss: Array.of(3261919, 1),
  X1Sas: Array.of(3261901, 1),
  X1Rsz: Array.of(3261819, 1),
  X1Msf: Array.of(3261319, 1),
  X1Reb: Array.of(3261805, 1),
  X1Ins: Array.of(3260914, 1),
  X1Csr: Array.of(3260318, 1),
  X1Arr: Array.of(3260118, 1),
  X1Aer: Array.of(3260105, 1),
  X1Hsr: Array.of(3260803, 1),
  X1Nsm: Array.of(2261913, 1),
  X1Ssm: Array.of(2261919, 1),
  X1Spm: Array.of(2261613, 1),
  X1Mcm: Array.of(2261303, 1),
  X1Rbm: Array.of(2261802, 1),
  X1Inm: Array.of(2260914, 1),
};

export const BACKEND_AWARDS = Array.of(
  {
    awdId: 3191305,
    code: 'Msr',
    type: 1,
    criteria: Array.of({ table: 'maps', field: 'COUNT(*)', expected: 7, where: 'mapid IN (0,1,2,3,4,5,6) AND `time` >= 1' }),
  },
  {
    awdId: 3190605,
    code: 'Fsr',
    type: 1,
    criteria: Array.of({ table: 'maps', field: 'COUNT(*)', expected: 6, where: 'mapid IN (100,101,102,103,105,601) AND `time` >= 1' }),
  },
  {
    awdId: 2021403,
    code: 'Ncm',
    type: 2,
    criteria: Array.of({ table: 'army', field: 'COUNT(*)', expected: 1, where: 'time0 >= 360000*### AND best0 >= 100*### AND win0 >= 100*###' }),
  },
  {
    awdId: 2020719,
    code: 'Gsm',
    type: 2,
    criteria: Array.of({ table: 'army', field: 'COUNT(*)', expected: 1, where: 'time1 >= 360000*### AND best1 >= 100*### AND win1 >= 100*###' }),
  },
  {
    awdId: 2021613,
    code: 'pmm',
    type: 2,
    criteria: Array.of({ table: 'army', field: 'COUNT(*)', expected: 1, where: 'time2 >= 360000*### AND best2 >= 100*### AND win2 >= 100*###' }),
  },
  {
    awdId: 2270521,
    code: 'Eum',
    type: 2,
    criteria: Array.of(
      { table: 'maps', field: 'COUNT(*)', expected: 3, where: 'mapid IN (10,11,110) AND `time` >= 1' },
      { table: 'maps', field: 'SUM(`time`)', expected: 180000, where: 'mapid IN (10,11,110) AND `time` >= 1' }
    ),
  },
  {
    awdId: 3271401,
    code: 'Nas',
    type: 1,
    criteria: Array.of(
      { table: 'maps', field: 'COUNT(*)', expected: 3, where: 'mapid IN (200,201,202) AND `time` >= 1' },
      { table: 'maps', field: 'SUM(`time`)', expected: 90000, where: 'mapid IN (200,201,202) AND `time` >= 1' }
    ),
  }
);

export const BACKEND_XPACK_AWARDS = Array.of(
  {
    awdId: 2261913,
    code: 'X1Nsm',
    type: 2,
    criteria: Array.of({ table: 'army', field: 'COUNT(*)', expected: 1, where: 'time3 >= 180000*### AND best3 >= 100*### AND win3 >= 50*###' }),
  },
  {
    awdId: 2261919,
    code: 'X1Ssm',
    type: 2,
    criteria: Array.of({ table: 'army', field: 'COUNT(*)', expected: 1, where: 'time4 >= 180000*### AND best4 >= 100*### AND win4 >= 50*###' }),
  },
  {
    awdId: 2261613,
    code: 'X1Spm',
    type: 2,
    criteria: Array.of({ table: 'army', field: 'COUNT(*)', expected: 1, where: 'time5 >= 180000*### AND best5 >= 100*### AND win5 >= 50*###' }),
  },
  {
    awdId: 2261303,
    code: 'X1Mcm',
    type: 2,
    criteria: Array.of({ table: 'army', field: 'COUNT(*)', expected: 1, where: 'time6 >= 180000*### AND best6 >= 100*### AND win6 >= 50*###' }),
  },
  {
    awdId: 2261802,
    code: 'X1Rbm',
    type: 2,
    criteria: Array.of({ table: 'army', field: 'COUNT(*)', expected: 1, where: 'time7 >= 180000*### AND best7 >= 100*### AND win7 >= 50*###' }),
  },
  {
    awdId: 2260914,
    code: 'X1Inm',
    type: 2,
    criteria: Array.of({ table: 'army', field: 'COUNT(*)', expected: 1, where: 'time8 >= 180000*### AND best8 >= 100*### AND win8 >= 50*###' }),
  },
  {
    awdId: 3261919,
    code: 'X1Nss',
    type: 1,
    criteria: Array.of(
      { table: 'army', field: 'COUNT(*)', expected: 1, where: 'time3 >= 180000' },
      { table: 'maps', field: 'COUNT(*)', expected: 3, where: 'mapid IN (300,301,304) AND `time` >= 1' }
    ),
  },
  {
    awdId: 3261901,
    code: 'X1Sas',
    type: 1,
    criteria: Array.of(
      { table: 'army', field: 'COUNT(*)', expected: 1, where: 'time4 >= 180000' },
      { table: 'maps', field: 'COUNT(*)', expected: 3, where: 'mapid IN (302,303,307) AND `time` >= 1' }
    ),
  },
  {
    awdId: 3261819,
    code: 'X1Rsz',
    type: 1,
    criteria: Array.of(
      { table: 'army', field: 'COUNT(*)', expected: 1, where: 'time5 >= 180000' },
      { table: 'maps', field: 'COUNT(*)', expected: 3, where: 'mapid IN (305,306,307) AND `time` >= 1' }
    ),
  },
  {
    awdId: 3261319,
    code: 'X1Msf',
    type: 1,
    criteria: Array.of(
      { table: 'army', field: 'COUNT(*)', expected: 1, where: 'time6 >= 180000' },
      { table: 'maps', field: 'COUNT(*)', expected: 3, where: 'mapid IN (300,301,304) AND `time` >= 1' }
    ),
  },
  {
    awdId: 3261805,
    code: 'X1Reb',
    type: 1,
    criteria: Array.of(
      { table: 'army', field: 'COUNT(*)', expected: 1, where: 'time7 >= 180000' },
      { table: 'maps', field: 'COUNT(*)', expected: 2, where: 'mapid IN (305,306) AND `time` >= 1' }
    ),
  },
  {
    awdId: 3260914,
    code: 'X1Ins',
    type: 1,
    criteria: Array.of(
      { table: 'army', field: 'COUNT(*)', expected: 1, where: 'time8 >= 180000' },
      { table: 'maps', field: 'COUNT(*)', expected: 2, where: 'mapid IN (302,303) AND `time` >= 1' }
    ),
  }
);
