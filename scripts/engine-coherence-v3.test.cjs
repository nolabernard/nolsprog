// Même test, avec le générateur v3 chargé (comme dans l'app).
globalThis.crypto ||= require('crypto').webcrypto;
globalThis.SteroidCatalogue=require('../exercise-catalogue.js');
globalThis.SteroidBuilder=require('../program-builder.js');
require('./engine-coherence.test.cjs');
