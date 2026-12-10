// Polkadot App colors: a Figma plugin that writes the generated palette into
// local variable collections. It works on every Figma plan, unlike the
// Variables REST API. Run it again after each palette release: it updates
// existing variables by name and never deletes anything.
//
// The build replaces the DATA placeholder with the generated collections.

const DATA = /* __DATA__ */ [];

const log = [];

async function importCollection(spec) {
  const existing = await figma.variables.getLocalVariableCollectionsAsync();
  let collection = existing.find((c) => c.name === spec.name);
  if (!collection) {
    collection = figma.variables.createVariableCollection(spec.name);
    log.push(`Created ${spec.name}`);
  }

  // Modes: rename the first, add the rest. Figma limits modes per collection by plan.
  const modeIds = [];
  for (let i = 0; i < spec.modes.length; i++) {
    const name = spec.modes[i];
    let mode = collection.modes.find((m) => m.name === name);
    if (!mode && i === 0 && collection.modes.length === 1 && !spec.modes.includes(collection.modes[0].name)) {
      collection.renameMode(collection.modes[0].modeId, name);
      mode = collection.modes[0];
    }
    if (!mode) {
      try {
        const id = collection.addMode(name);
        mode = { modeId: id, name };
      } catch (e) {
        log.push(`${spec.name}: could not add mode "${name}" (your Figma plan may limit modes per collection)`);
        modeIds.push(null);
        continue;
      }
    }
    modeIds.push(mode.modeId);
  }

  const variables = await figma.variables.getLocalVariablesAsync('COLOR');
  const byName = new Map(variables.filter((v) => v.variableCollectionId === collection.id).map((v) => [v.name, v]));
  let created = 0;
  for (const v of spec.variables) {
    let variable = byName.get(v.name);
    if (!variable) {
      variable = figma.variables.createVariable(v.name, collection, 'COLOR');
      created++;
    }
    variable.scopes = v.scopes;
    variable.description = v.description;
    v.values.forEach(([r, g, b, a], i) => {
      if (modeIds[i]) variable.setValueForMode(modeIds[i], { r, g, b, a });
    });
  }
  log.push(`${spec.name}: ${spec.variables.length} variables (${created} new) in ${modeIds.filter(Boolean).length} modes`);
}

(async () => {
  try {
    for (const spec of DATA) await importCollection(spec);
    figma.notify('Polkadot App colors imported');
    figma.closePlugin(log.join('\n'));
  } catch (e) {
    figma.closePlugin(`Import failed: ${e.message}`);
  }
})();
