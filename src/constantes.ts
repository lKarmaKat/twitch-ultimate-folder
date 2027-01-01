import type * as t from 'src/service_worker/models/userStructure';

// export const CLIENT_ID = '0cccietj726skd2jwlf39ymhmyzbi7';
export const CLIENT_ID = '1baau10iaxptnjjl9o9yt6kb8ibrv9';
export const POLLING_INTERVAL = 6000;
/** Ceiling of the failure backoff applied on top of the rate limit ladder. */
export const MAX_BACKOFF_INTERVAL = 60000;
export const ALL_OTHER_CHANNELS = -1;
export const GET_STREAMS_REF = 'GET_STREAMS_REF';
export const GET_CURRENT_CONFIGURATION = 'GET_CURRENT_CONFIGURATION';
export const SAVE_CHANNELS_LIST = 'SAVE_CHANNELS_LIST';
export const RESET_CONFIG = 'RESET_CONFIG';
/** Config page asks the worker for the infos of channels it no longer follows. */
export const RESOLVE_UNFOLLOWED = 'RESOLVE_UNFOLLOWED';
export const DISPLAY_POPUP = 'DISPLAY_POPUP';
export const OPEN_HELP_PAGE = 'OPEN_HELP_PAGE';
/** Handshake posted by the service worker on every port connection. */
export const PORT_READY = 'PORT_READY';
export const HIDE_POPUP = 'HIDE_POPUP';
export const ALIGNMENT = 'ALIGNMENT';
export const CHANGE_ALIGNMENT = 'CHANGE_ALIGNMENT';
export const GET_ALIGNMENT = 'GET_ALIGNMENT';
export const SKIN = 'SKIN';
export const CHANGE_SKIN = 'CHANGE_SKIN';
export const GET_SKIN = 'GET_SKIN';
export const FLYOUT_SIDE = 'FLYOUT_SIDE';
export const CHANGE_FLYOUT_SIDE = 'CHANGE_FLYOUT_SIDE';
export const GET_FLYOUT_SIDE = 'GET_FLYOUT_SIDE';
export const LOCALE = 'LOCALE';
export const CHANGE_LOCALE = 'CHANGE_LOCALE';
export const GET_LOCALE = 'GET_LOCALE';
export const IS_USER_LOGGED_IN = 'IS_USER_LOGGED_IN';
export const AUTH_DEVICE_CODE = 'AUTH_DEVICE_CODE';
/** Content script reports the userId read from the Twitch session cookie (null = logged out). */
export const SESSION_USER_CHANGED = 'SESSION_USER_CHANGED';
/** Service worker asks a tab about its current session (action popup path). */
export const GET_SESSION_USER = 'GET_SESSION_USER';
/** Only entry point of the device flow: never triggered automatically. */
export const START_AUTH = 'START_AUTH';
/** Authentication state broadcast on the `auth` port. */
export const AUTH_STATE = 'AUTH_STATE';
/** Config page asks the worker to proxy a Helix category search (needs the shared token). */
export const SEARCH_CATEGORIES = 'SEARCH_CATEGORIES';

// Auth states: three for the sidebar, four for the action popup, which can be
// opened from a non-Twitch tab where the session is unknowable.
export const AUTH_NOT_ON_TWITCH = 'NOT_ON_TWITCH';
export const AUTH_NO_SESSION = 'NO_SESSION';
export const AUTH_NEED_AUTH = 'NEED_AUTH';
export const AUTH_READY = 'READY';

// chrome.storage.local keys, one per user. Tokens and configs stay separate:
// saveConfig read-modify-writes while token refresh writes on a timer.
export const tokenKey = (userId: string | number) => `token_${userId}`;
export const configKey = (userId: string | number) => `config_${userId}`;
// Channel infos (name, avatar) kept across worker restarts: a config holds only
// ids, and an unfollowed channel is no longer in any Twitch answer. Not per
// user, a channel's name does not depend on who follows it.
export const CHANNELS_CACHE_KEY = 'channels_cache';
export const CHANNELS_CACHE_MAX = 2000;

export let TYPE_LIST = 'list'
/** Item carrying only a label: no channel, no body, no open state. */
export const TYPE_SEPARATOR = 'separator'


export const EXTENDED_ON_STARTUP = 0;
export const EXTENDEDS_ON_HOVER = 1;
export const EXTENDEDS_ON_CLICK = 2;
export const SHOW_EVEN_IF_NO_LIVE = 3;

export const CUSTOM_SORT = 0;
export const VIEWER_SORT = 1;
export const ALPHA_SORT = 2;

export const ALL_OTHER_HEADER_NONE = 0;
export const ALL_OTHER_HEADER_SORTABLE = 1;
export const ALL_OTHER_HEADER_TYPE = [
  { id: ALL_OTHER_HEADER_NONE, name: 'allOtherHeader.none' },
  { id: ALL_OTHER_HEADER_SORTABLE, name: 'allOtherHeader.sortable' },
];

export const PARAM_ALIGNMENT_LEFT = 'alignmentLeft';
export const PARAM_ALIGNMENT = 'alignment';
export const ALIGNMENT_AUTO = 0;
export const ALIGNMENT_LEFT = 1;
export const ALIGNMENT_RIGHT = 2;
export const ALIGNMENT_TYPE = [
  { id: ALIGNMENT_AUTO, name: 'actionPopup.flyoutSideAuto' },
  { id: ALIGNMENT_LEFT, name: 'actionPopup.left' },
  { id: ALIGNMENT_RIGHT, name: 'actionPopup.right' }
];
/** chrome.storage.local key, 1/0: 1 = channel rows highlight on hover. Default off keeps today's look. */
export const PARAM_SKIN_MODERN = 'skinModern';
/** chrome.storage.local key, a FLYOUT_SIDE_* id: side the flyout panel opens on. */
export const PARAM_FLYOUT_SIDE = 'flyoutSide';
export const PARAM_TELEMETRY_ENABLED = 'telemetryEnabled';
export const PARAM_TELEMETRY_LAST_SENT = 'telemetryLastSentAt';
export const PARAM_INSTALLED_AT = 'installedAt';

// Auto is 0, so an install that never stored the key measures the free room
// instead of committing to a side that may sit off-screen.
export const FLYOUT_SIDE_AUTO = 0;
export const FLYOUT_SIDE_LEFT = 1;
export const FLYOUT_SIDE_RIGHT = 2;
export const FLYOUT_SIDE_TYPE = [
  { id: FLYOUT_SIDE_AUTO, name: 'actionPopup.flyoutSideAuto' },
  { id: FLYOUT_SIDE_LEFT, name: 'actionPopup.left' },
  { id: FLYOUT_SIDE_RIGHT, name: 'actionPopup.right' }
];
/** Drives both the auto side pick and the panel's own width (FlyoutPopup.svelte). */
export const FLYOUT_PANEL_WIDTH = 220;

// Medium is 0: every config saved before the option existed already holds
// `height: 0`, so they stay on the current dimensions without a migration.
export const HEADER_HEIGHT_MEDIUM = 0;
export const HEADER_HEIGHT_SMALL = 1;
export const HEADER_HEIGHT_TYPE = [
  { id: HEADER_HEIGHT_MEDIUM, name: 'headerHeight.medium' },
  { id: HEADER_HEIGHT_SMALL, name: 'headerHeight.small' }
]


// The `label`/`tooltip`/`name` below are i18n keys resolved with $_() in the
// components ($_ cannot be used from a .ts file).
export const BEHAVIOUR = [
{id: EXTENDED_ON_STARTUP, label: 'behaviour.extendedOnStartup.label', tooltip: 'behaviour.extendedOnStartup.tooltip'},
{id: EXTENDEDS_ON_HOVER, label: 'behaviour.extendsOnHover.label', tooltip: 'behaviour.extendsOnHover.tooltip'},
{id: EXTENDEDS_ON_CLICK, label: 'behaviour.extendsOnClick.label', tooltip: 'behaviour.extendsOnClick.tooltip'},
{id: SHOW_EVEN_IF_NO_LIVE, label: 'behaviour.showEvenIfOffline.label', tooltip: 'behaviour.showEvenIfOffline.tooltip'},
];

export const STYLE_PILL_HEADER = 'pillHeader';
export const STYLE_INDENT_RAIL = 'indentRail';
export const STYLE_HAS_BAR = 'hasBar';
export const STYLE_DOCK_LIVE_HALO = 'dockLiveHalo';

// `group` is the `style` sub-object the flag is stored in.
export const STYLE_OPTIONS = [
{key: STYLE_PILL_HEADER, group: 'header', label: 'styleOptions.pillHeader.label', tooltip: 'styleOptions.pillHeader.tooltip'},
{key: STYLE_INDENT_RAIL, group: 'content', label: 'styleOptions.indentRail.label', tooltip: 'styleOptions.indentRail.tooltip'},
{key: STYLE_HAS_BAR, group: 'header', label: 'styleOptions.hasBar.label', tooltip: 'styleOptions.hasBar.tooltip'},
// Only ever shown in ConfigPannel for LIST_LAYOUT_DOCK.
{key: STYLE_DOCK_LIVE_HALO, group: 'content', label: 'styleOptions.dockLiveHalo.label', tooltip: 'styleOptions.dockLiveHalo.tooltip'},
];

export const TYPE_CHEVRON = 'chevron';
export const TYPE_EXCLUSIVE = 'exclusive';
export const TYPE_HEADLESS = 'headless';

export const TYPE_OFFLINE = 'offline';
// Hidden is 0: a config saved before the option existed keeps hiding them.
export const OFFLINE_HIDDEN = 0;
export const OFFLINE_MIXED = 1;
export const OFFLINE_BOTTOM = 2;
export const OFFLINE_OPTIONS = [
  {id: OFFLINE_HIDDEN, name: 'offlineMode.hidden'},
  {id: OFFLINE_MIXED, name: 'offlineMode.mixed'},
  {id: OFFLINE_BOTTOM, name: 'offlineMode.bottom'},
];

// All false by default: a config saved before they existed keeps rendering as
// it did.
export const TYPE_OPTIONS = [
{key: TYPE_CHEVRON, label: 'typeOptions.chevron.label', tooltip: 'typeOptions.chevron.tooltip'},
{key: TYPE_EXCLUSIVE, label: 'typeOptions.exclusive.label', tooltip: 'typeOptions.exclusive.tooltip'},
// Only ever shown in ConfigPannel for LIST_LAYOUT_DOCK, LIST_LAYOUT_STACK,
// LIST_LAYOUT_GRID and LIST_LAYOUT_SPLIT: false by default so an existing
// list saved before this option existed keeps showing its header.
{key: TYPE_HEADLESS, label: 'typeOptions.headless.label', tooltip: 'typeOptions.headless.tooltip'},
];

// 0 is today's row-per-channel rendering: a config saved before layouts
// existed keeps rendering exactly as it did.
export const LIST_LAYOUT_STACK = 0;
export const LIST_LAYOUT_SPLIT = 1;
export const LIST_LAYOUT_FLYOUT = 2;
export const LIST_LAYOUT_TABS = 3;
export const LIST_LAYOUT_GRID = 4;
export const LIST_LAYOUT_DOCK = 5;
export const LIST_LAYOUT_OPTIONS = [
  {id: LIST_LAYOUT_STACK, name: 'listLayout.stack'},
  {id: LIST_LAYOUT_SPLIT, name: 'listLayout.split'},
  {id: LIST_LAYOUT_FLYOUT, name: 'listLayout.flyout'},
  {id: LIST_LAYOUT_TABS, name: 'listLayout.tabs'},
  {id: LIST_LAYOUT_GRID, name: 'listLayout.grid'},
  {id: LIST_LAYOUT_DOCK, name: 'listLayout.dock'},
];
// Layouts whose body isn't a vertical rail, so the indentRail checkbox has
// nothing to attach to and is hidden in ConfigPannel.
export const LIST_LAYOUTS_WITHOUT_RAIL = [LIST_LAYOUT_DOCK, LIST_LAYOUT_FLYOUT];
export const LIST_LAYOUTS_WITH_HEADLESS = [LIST_LAYOUT_DOCK, LIST_LAYOUT_STACK, LIST_LAYOUT_GRID, LIST_LAYOUT_SPLIT];

export const SORT_STRATEGY = [
  {id: CUSTOM_SORT, type: 'CUSTOM_SORT', name: 'sort.custom'},
  {id: VIEWER_SORT, type: 'VIEWER_SORT', name: 'sort.viewer'},
  {id: ALPHA_SORT, type: 'ALPHA_SORT', name: 'sort.alpha'},
]

// smartList: `items` stops being fixed ids and becomes a rule, re-evaluated on
// every poll tick against the followed channels. 'manual' is the default so
// every config saved before this option existed keeps behaving as a plain list.
export const SOURCE_KIND_MANUAL = 'manual';
export const SOURCE_KIND_GAME = 'game';
export const SOURCE_KIND_LANGUAGE = 'language';
export const SOURCE_KIND_FRESH = 'fresh';
export const SOURCE_KIND_OPTIONS = [
  {id: SOURCE_KIND_MANUAL, name: 'sourceKind.manual'},
  {id: SOURCE_KIND_GAME, name: 'sourceKind.game'},
  {id: SOURCE_KIND_LANGUAGE, name: 'sourceKind.language'},
  {id: SOURCE_KIND_FRESH, name: 'sourceKind.fresh'},
];

// Native names, not i18n keys: matches how Twitch's own directory language
// filter displays them, and avoids 30 entries x 15 locales for no benefit.
export const TWITCH_LANGUAGE_CODES = [
  {id: 'en', label: 'English'},
  {id: 'fr', label: 'Français'},
  {id: 'es', label: 'Español'},
  {id: 'de', label: 'Deutsch'},
  {id: 'it', label: 'Italiano'},
  {id: 'pt', label: 'Português'},
  {id: 'ru', label: 'Русский'},
  {id: 'ja', label: '日本語'},
  {id: 'ko', label: '한국어'},
  {id: 'zh', label: '中文'},
  {id: 'pl', label: 'Polski'},
  {id: 'tr', label: 'Türkçe'},
  {id: 'ar', label: 'العربية'},
  {id: 'th', label: 'ภาษาไทย'},
  {id: 'vi', label: 'Tiếng Việt'},
  {id: 'id', label: 'Bahasa Indonesia'},
  {id: 'ms', label: 'Bahasa Melayu'},
  {id: 'nl', label: 'Nederlands'},
  {id: 'sv', label: 'Svenska'},
  {id: 'fi', label: 'Suomi'},
  {id: 'da', label: 'Dansk'},
  {id: 'no', label: 'Norsk'},
  {id: 'cs', label: 'Čeština'},
  {id: 'hu', label: 'Magyar'},
  {id: 'ro', label: 'Română'},
  {id: 'sk', label: 'Slovenčina'},
  {id: 'bg', label: 'български'},
  {id: 'el', label: 'Ελληνικά'},
  {id: 'he', label: 'עברית'},
  {id: 'hi', label: 'हिन्दी'},
  {id: 'tl', label: 'Filipino'},
  {id: 'asl', label: 'American Sign Language'},
  {id: 'other', label: 'Other'},
];

export const DEFAULT_ROTATE_SECONDS = 7;
export const MIN_ROTATE_SECONDS = 3;

// Built fresh on every use, like createNewList(): a shared reference would let
// one list's rule edits corrupt another's default.
export function createDefaultSource() {
  return {
    kind: SOURCE_KIND_MANUAL,
    games: [],
    // Mirror of games[0], kept so a version without the cycle reads the rule.
    game_id: null,
    game_name: null,
    language: null,
    freshMinutes: 10,
    autoRotate: false,
    rotateSeconds: DEFAULT_ROTATE_SECONDS
  };
}

/* Every colour holds at least 3.2:1 against both Twitch backgrounds. Yellow and
   gold cannot in one shade: the light theme stylesheets override their variable. */
export const THEME_COLOR = [
  {
    id: 1,
    name: 'bar.purple',
    color: "#9147FF"
  },{
    id: 2,
    name: 'bar.green',
    color: "#009E42"
  },{
    id: 3,
    name: 'bar.orange',
    color: "#F05800"
  },{
    id: 4,
    name: 'bar.red',
    color: "#FF3F38"
  },{
    id: 5,
    name: 'bar.amber',
    color: "#C27B00"
  },{
    id: 6,
    name: 'bar.teal',
    color: "#009980"
  },{
    id: 7,
    name: 'bar.cyan',
    color: "#0093B8"
  },{
    id: 8,
    name: 'bar.blue',
    color: "#058AFF"
  },{
    id: 9,
    name: 'bar.indigo',
    color: "#6B7FFF"
  },{
    id: 10,
    name: 'bar.lavender',
    color: "#A666FF"
  },{
    id: 11,
    name: 'bar.magenta',
    color: "#E32EFF"
  },{
    id: 12,
    name: 'bar.pink',
    color: "#FF3388"
  },{
    id: 13,
    name: 'bar.graphite',
    color: "#7E7E92"
  },{
    id: 14,
    name: 'bar.scarlet',
    color: "#DB0700"
  },{
    id: 15,
    name: 'bar.brick',
    color: "#AD4C45"
  },{
    id: 16,
    name: 'bar.caramel',
    color: "#A36200"
  },{
    id: 17,
    name: 'bar.gold',
    color: "var(--list-gold, #E0B040)"
  },{
    id: 18,
    name: 'bar.yellow',
    color: "var(--list-yellow, #FFD60A)"
  },{
    id: 19,
    name: 'bar.olive',
    color: "#706D1C"
  },{
    id: 20,
    name: 'bar.forest',
    color: "#257A00"
  },{
    id: 21,
    name: 'bar.petrol',
    color: "#31737A"
  },{
    id: 22,
    name: 'bar.denim',
    color: "#4967B8"
  },{
    id: 23,
    name: 'bar.ultramarine',
    color: "#4053FF"
  },{
    id: 24,
    name: 'bar.royalPurple',
    color: "#B300D6"
  },{
    id: 25,
    name: 'bar.orchid',
    color: "#C554D1"
  },{
    id: 26,
    name: 'bar.plum',
    color: "#A8439B"
  },{
    id: 27,
    name: 'bar.fuchsia',
    color: "#E000B4"
  },{
    id: 28,
    name: 'bar.raspberry',
    color: "#D10062"
  },{
    id: 29,
    name: 'bar.taupe',
    color: "#80645C"
  },{
    id: 30,
    name: 'bar.khaki',
    color: "#848F4F"
  },{
    id: 31,
    name: 'bar.wisteria',
    color: "#8D6BC2"
  },{
    id: 32,
    name: 'bar.oldRose',
    color: "#C76D8E"
  }
]

/* Picker order, by hue. Ids are saved in user configs: never renumber them. */
export const THEME_COLOR_ORDER = [
  14, 4, 15, 3, 16, 5, 17, 18,
  19, 20, 2, 6, 21, 7, 8, 22,
  9, 23, 1, 10, 24, 11, 25, 26,
  27, 28, 12, 29, 30, 13, 31, 32
]


export const COUNTER_TYPE = [
  {
    id: 1,
    name: 'counterType.bareCounter'
  }, {
    id: 2,
    name: 'counterType.badge'
  }, {
    id: 3,
    name: 'counterType.nakedBadge'
  }, {
    id: 4,
    name: 'counterType.withTotalCount'
  }, {
    id: 5,
    name: 'counterType.withLiveIcon'
  }, {
    id: 6,
    name: 'counterType.totalViewers'
  }, {
    id: 7,
    name: 'counterType.avatars'
  }
]


// Built fresh on every use: assigning them directly would share the template
// reference, so any caller mutation would corrupt every list created later.
export function createNewList(): t.I_NEW_LIST {
  return {
    id: 'node1',
    name: 'default',
    items: [],
    behavior: {
      [EXTENDED_ON_STARTUP]: true,
      [EXTENDEDS_ON_HOVER]: false,
      [EXTENDEDS_ON_CLICK]: true,
      [SHOW_EVEN_IF_NO_LIVE]: false
    },
    sort: SORT_STRATEGY[CUSTOM_SORT].id,
    source: createDefaultSource(),
    style: {
      theme: 0, // 0 = none, id into THEME_COLOR
      header: {
        [STYLE_PILL_HEADER]: false,
        [STYLE_HAS_BAR]: false
      },
      content: {
        contentColor: "#808080",
        [STYLE_INDENT_RAIL]: false,
        [STYLE_DOCK_LIVE_HALO]: false
      }
    },
    type: {
      height: 0,
      iconType: 0, // ICON_NONE (see svelte/components/icons/index.ts): no icon, no reserved space
      viewerCountType: 2,
      [TYPE_CHEVRON]: false,
      [TYPE_EXCLUSIVE]: false,
      [TYPE_HEADLESS]: false,
      [TYPE_OFFLINE]: OFFLINE_HIDDEN,
      layout: LIST_LAYOUT_STACK,
      columns: 2, // split + grid
      maxItems: 0 // 0 = unlimited
    }
  };
}

export function createStartupConf(): t.I_CONFIG {
  return { rootList: createNewList() };
}

// Recursive freeze: ES modules are strict mode, so a forgotten mutation throws
// a TypeError instead of silently corrupting the template.
function deepFreeze<T>(o: T): T {
  Object.values(o as any).forEach(v => {
    if (v && typeof v === 'object') deepFreeze(v);
  });
  return Object.freeze(o);
}

/** Read-only. Use createNewList() for a mutable object. */
export const NEW_LIST: t.I_NEW_LIST = deepFreeze(createNewList());

/** Read-only. Use createStartupConf() for a mutable object. */
export const STARTUP_CONF: t.I_CONFIG = deepFreeze(createStartupConf());
// export let NAMED_CONFIG: t.NamedConfig = {
//       configName: 'default',
//       config: STARTUP_CONF
// }
export function createStartupUserConfigs(userId = 0): t.UserConfigs {
  return {
    userId,
    currentConfig: 'default',
    configsList: [
      createStartupConf()
    ]
  };
}

/** Read-only. Use createStartupUserConfigs() for a mutable object. */
export const STARTUP_USER_CONFIGS: t.UserConfigs = deepFreeze(createStartupUserConfigs());

export const currentConfig = 'currentConfig';

export const ALL_OTHER_CHANNELS_ELEMENT = {
        "id": ALL_OTHER_CHANNELS,
        "channel_id": ALL_OTHER_CHANNELS,
        "channel_name": "All other channels",
        "sort": ALPHA_SORT,
        "type": ALL_OTHER_HEADER_NONE,
        "height": HEADER_HEIGHT_MEDIUM,
        "iconType": 0,
        "isLive": false,
        "profile_image_url": "../../assets/all_other_channels.png",
        "viewer_count": 0, 
        "language": "", 
        "game_name": "",
        "title": ""
    }

/** Avatar shown for a config entry whose channel is no longer followed. */
export const UNFOLLOWED_CHANNEL_IMAGE = "../../assets/unfollowed.png";
// export let UPDATE_STREAM_INFO = 'UPDATE_STREAM_INFO';
// export let UPDATE_STREAM_INFO = 'UPDATE_STREAM_INFO';
// export let UPDATE_STREAM_INFO = 'UPDATE_STREAM_INFO';
// export let UPDATE_STREAM_INFO = 'UPDATE_STREAM_INFO';