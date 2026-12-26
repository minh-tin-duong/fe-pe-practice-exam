// Exam catalogue. The engine (app.js) is generic: every exam (discipline) sets its CBT rules here, and each mock
// form is a data pack that calls NCEES.registerPack({ id, areas, questions }).
//   src:   a pack file in this repo (own content only).
//   local: a pack the user imports from a file on their own computer (kept in the browser, never in this repo),
//          for copyrighted material such as an NCEES practice exam.
// To add an exam later (for example PE Construction), give it rules + forms and set ready: true.
window.NCEES = {
  packs: {},
  registerPack: function (p) { this.packs[p.id] = p; },
  figs: {},   // diagrams for the Explain panel, by form id and question number
  registerFigs: function (id, f) { this.figs[id] = f; },
  families: [
    { id: 'FE', name: 'FE', full: 'Fundamentals of Engineering', exams: [
      { id: 'fe-civil', name: 'Civil', ready: true,
        rules: {
          sections: [55, 55],        // questions per section; a submitted section cannot be reopened
          examMinutes: 320,          // 5 h 20 min of exam time, shared by both sections
          breakMinutes: 25,          // optional scheduled break after section 1; extra break time comes off the exam clock
          day: { nda: 2, tutorial: 8, total: 355 },   // minutes, NCEES Examinee Guide (November 2026)
          paceSeconds: 174,          // advisory 2.9 min per question (320 min / 110 questions = 2.91)
          target: 70                 // personal study target in percent (NCEES does not publish a cut score)
        },
        handbook: { key: 'fe-handbook-10.6', title: 'FE Reference Handbook 10.6', expect: 'FE Reference Handbook', version: '10.6', file: 'fe-handbook-10-6.pdf' },
        calculator: 'TI-36X Pro',
        forms: [
          { id: 'fe-civil-m1', label: 'Mock 1', src: 'exams/fe-civil/mock1.js', figs: 'exams/fe-civil/figs1.js', ready: true, desc: 'mock1' },
          // ids stay fixed so saved attempts and history keep pointing at the right form after a rename
          { id: 'fe-civil-m3', label: 'Mock 2', src: 'exams/fe-civil/mock3.js', figs: 'exams/fe-civil/figs3.js', ready: true, desc: 'mock3' },
          { id: 'fe-civil-m2', label: 'Official NCEES Practice Exam', local: true, ready: true, desc: 'official', guide: 'official', file: 'fe-civil-mock2.ncees-pack.json' }
        ] },
      { id: 'fe-chemical', name: 'Chemical' },
      { id: 'fe-electrical', name: 'Electrical and Computer' },
      { id: 'fe-environmental', name: 'Environmental' },
      { id: 'fe-industrial', name: 'Industrial and Systems' },
      { id: 'fe-mechanical', name: 'Mechanical' },
      { id: 'fe-other', name: 'Other Disciplines' }
    ] },
    { id: 'PE', name: 'PE', full: 'Principles and Practice of Engineering', exams: [
      { id: 'pe-civil-construction', name: 'Civil: Construction' },
      { id: 'pe-civil-geotechnical', name: 'Civil: Geotechnical' },
      { id: 'pe-civil-structural', name: 'Civil: Structural' },
      { id: 'pe-civil-transportation', name: 'Civil: Transportation' },
      { id: 'pe-civil-water', name: 'Civil: Water Resources and Environmental' },
      { id: 'pe-environmental', name: 'Environmental' },
      { id: 'pe-mechanical', name: 'Mechanical' }
    ] }
  ]
};
