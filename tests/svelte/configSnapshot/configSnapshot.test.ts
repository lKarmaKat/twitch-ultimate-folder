import { applyListDefaults, snapshotConfig } from "@src/svelte/configSnapshot.ts";
import * as CST from "@src/constantes.ts";
import { describe, test, expect } from "@jest/globals";

const oldList = () => ({
    id: 'node1',
    name: 'default',
    items: [{ id: CST.ALL_OTHER_CHANNELS, channel_id: CST.ALL_OTHER_CHANNELS }, { id: '12', channel_id: 12 }],
    behavior: {},
    style: { header: {}, content: {} },
    type: { iconType: 0, viewerCountType: 2 },
    sort: CST.CUSTOM_SORT
});

describe("snapshotConfig", () => {
    test("applying defaults to a pre-option config is not a change", () => {
        const saved = { rootList: oldList() };
        const opened = { rootList: oldList() };
        applyListDefaults(opened.rootList);
        expect(snapshotConfig(opened)).toBe(snapshotConfig(saved));
    });

    test("values written back by the options form are not a change", () => {
        const opened: any = { rootList: oldList() };
        for (const { id } of CST.BEHAVIOUR) opened.rootList.behavior[id] = false;
        opened.rootList.style.theme = '';
        expect(snapshotConfig(opened)).toBe(snapshotConfig({ rootList: oldList() }));
    });

    test("does not mutate its argument", () => {
        const config = { rootList: oldList() };
        snapshotConfig(config);
        expect(config).toEqual({ rootList: oldList() });
    });

    test("ignores channel runtime fields and unreachable lists", () => {
        const noisy: any = { rootList: oldList(), "7": oldList() };
        noisy.rootList.items[1].viewer_count = 99;
        expect(snapshotConfig(noisy)).toBe(snapshotConfig({ rootList: oldList() }));
    });

    test("detects a renamed list and a removed channel", () => {
        const saved = snapshotConfig({ rootList: oldList() });
        const renamed = oldList();
        renamed.name = 'other';
        const emptied = oldList();
        emptied.items.pop();
        expect(snapshotConfig({ rootList: renamed })).not.toBe(saved);
        expect(snapshotConfig({ rootList: emptied })).not.toBe(saved);
    });
});
