const EMOJI_MAP: Record<string, string> = {
  // smileys
  ':smile:': '😄', ':laughing:': '😆', ':blush:': '😊', ':smiley:': '😃',
  ':relaxed:': '☺️', ':smirk:': '😏', ':heart_eyes:': '😍', ':kissing_heart:': '😘',
  ':kissing:': '😗', ':flushed:': '😳', ':relieved:': '😌', ':satisfied:': '😆',
  ':grin:': '😁', ':wink:': '😉', ':stuck_out_tongue_winking_eye:': '😜',
  ':stuck_out_tongue:': '😛', ':sleeping:': '😴', ':worried:': '😟',
  ':frowning:': '😦', ':anguished:': '😧', ':open_mouth:': '😮',
  ':grimacing:': '😬', ':confused:': '😕', ':hushed:': '😯',
  ':expressionless:': '😑', ':unamused:': '😒', ':sweat_smile:': '😅',
  ':sweat:': '😓', ':disappointed_relieved:': '😥', ':weary:': '😩',
  ':pensive:': '😔', ':disappointed:': '😞', ':confounded:': '😖',
  ':fearful:': '😨', ':cold_sweat:': '😰', ':persevere:': '😣',
  ':cry:': '😢', ':sob:': '😭', ':joy:': '😂', ':astonished:': '😲',
  ':scream:': '😱', ':tired_face:': '😫', ':angry:': '😠',
  ':rage:': '😡', ':triumph:': '😤', ':sleepy:': '😪',
  ':yum:': '😋', ':mask:': '😷', ':sunglasses:': '😎',
  ':dizzy_face:': '😵', ':imp:': '👿', ':neutral_face:': '😐',
  ':no_mouth:': '😶', ':innocent:': '😇', ':alien:': '👽',
  ':skull:': '💀', ':ghost:': '👻', ':robot:': '🤖',
  ':clown:': '🤡', ':thinking:': '🤔', ':nerd:': '🤓',

  // gestures
  ':thumbsup:': '👍', ':+1:': '👍', ':thumbsdown:': '👎',
  ':-1:': '👎', ':ok_hand:': '👌', ':punch:': '👊',
  ':fist:': '✊', ':wave:': '👋', ':hand:': '✋',
  ':clap:': '👏', ':raised_hands:': '🙌', ':pray:': '🙏',
  ':point_up:': '☝️', ':point_down:': '👇', ':point_left:': '👈',
  ':point_right:': '👉', ':muscle:': '💪',

  // symbols
  ':heart:': '❤️', ':yellow_heart:': '💛', ':green_heart:': '💚',
  ':blue_heart:': '💙', ':purple_heart:': '💜', ':broken_heart:': '💔',
  ':sparkling_heart:': '💖', ':heartpulse:': '💗', ':heartbeat:': '💓',
  ':star:': '⭐', ':star2:': '🌟', ':dizzy:': '💫', ':sparkles:': '✨',
  ':boom:': '💥', ':fire:': '🔥', ':zap:': '⚡', ':snowflake:': '❄️',
  ':sunny:': '☀️', ':cloud:': '☁️', ':umbrella:': '☂️', ':rainbow:': '🌈',

  // objects
  ':book:': '📖', ':books:': '📚', ':bookmark:': '🔖',
  ':pencil:': '📝', ':pen:': '🖊️', ':memo:': '📝',
  ':computer:': '💻', ':keyboard:': '⌨️', ':desktop:': '🖥️',
  ':phone:': '📱', ':email:': '📧', ':mailbox:': '📬',
  ':package:': '📦', ':gift:': '🎁', ':key:': '🔑',
  ':lock:': '🔒', ':unlock:': '🔓', ':bulb:': '💡',
  ':wrench:': '🔧', ':hammer:': '🔨', ':gear:': '⚙️',
  ':link:': '🔗', ':pushpin:': '📌', ':paperclip:': '📎',
  ':scissors:': '✂️', ':triangular_ruler:': '📐', ':magnifying_glass:': '🔍',

  // nature
  ':dog:': '🐶', ':cat:': '🐱', ':mouse:': '🐭', ':rabbit:': '🐰',
  ':bear:': '🐻', ':panda:': '🐼', ':penguin:': '🐧', ':bird:': '🐦',
  ':fish:': '🐟', ':whale:': '🐳', ':dolphin:': '🐬', ':turtle:': '🐢',
  ':bug:': '🐛', ':bee:': '🐝', ':butterfly:': '🦋', ':snail:': '🐌',
  ':tree:': '🌳', ':evergreen_tree:': '🌲', ':cactus:': '🌵',
  ':flower:': '🌸', ':rose:': '🌹', ':sunflower:': '🌻',
  ':leaves:': '🍃', ':mushroom:': '🍄', ':earth:': '🌍',
  ':globe:': '🌐', ':moon:': '🌙', ':sun:': '🌞',

  // food
  ':apple:': '🍎', ':green_apple:': '🍏', ':banana:': '🍌',
  ':grapes:': '🍇', ':watermelon:': '🍉', ':strawberry:': '🍓',
  ':peach:': '🍑', ':lemon:': '🍋', ':cherry:': '🍒',
  ':pizza:': '🍕', ':hamburger:': '🍔', ':fries:': '🍟',
  ':taco:': '🌮', ':burrito:': '🌯', ':egg:': '🥚',
  ':coffee:': '☕', ':tea:': '🍵', ':beer:': '🍺', ':wine:': '🍷',
  ':cake:': '🎂', ':cookie:': '🍪', ':chocolate:': '🍫',
  ':candy:': '🍬', ':ice_cream:': '🍨', ':doughnut:': '🍩',

  // travel & activities
  ':rocket:': '🚀', ':airplane:': '✈️', ':car:': '🚗',
  ':bus:': '🚌', ':train:': '🚆', ':ship:': '🚢',
  ':bike:': '🚲', ':trophy:': '🏆', ':medal:': '🏅',
  ':soccer:': '⚽', ':basketball:': '🏀', ':football:': '🏈',
  ':baseball:': '⚾', ':tennis:': '🎾', ':bowling:': '🎳',
  ':golf:': '⛳', ':fishing:': '🎣', ':skiing:': '🎿',
  ':dart:': '🎯', ':video_game:': '🎮', ':joystick:': '🕹️',
  ':music:': '🎵', ':notes:': '🎶', ':guitar:': '🎸',
  ':microphone:': '🎤', ':headphones:': '🎧', ':art:': '🎨',
  ':camera:': '📷', ':movie:': '🎬', ':tv:': '📺',
  ':bell:': '🔔', ':loudspeaker:': '📢', ':flag:': '🏁',

  // status indicators
  ':white_check_mark:': '✅', ':heavy_check_mark:': '✔️',
  ':x:': '❌', ':negative_squared_cross_mark:': '❎',
  ':warning:': '⚠️', ':no_entry:': '⛔', ':no_entry_sign:': '🚫',
  ':bangbang:': '‼️', ':question:': '❓', ':exclamation:': '❗',
  ':grey_question:': '❔', ':grey_exclamation:': '❕',
  ':100:': '💯', ':heavy_plus_sign:': '➕', ':heavy_minus_sign:': '➖',
  ':heavy_multiplication_x:': '✖️', ':heavy_division_sign:': '➗',
  ':arrow_right:': '➡️', ':arrow_left:': '⬅️', ':arrow_up:': '⬆️',
  ':arrow_down:': '⬇️', ':recycle:': '♻️', ':infinity:': '♾️',
  ':copyright:': '©️', ':registered:': '®️', ':tm:': '™️',
  ':information_source:': 'ℹ️', ':checkered_flag:': '🏁',
  ':construction:': '🚧', ':rotating_light:': '🚨',
};

const EMOJI_SHORTCODE_REGEX = /:([\w+-]+):/g;

export function replaceEmojiShortcodes(text: string): string {
  return text.replace(EMOJI_SHORTCODE_REGEX, (match) => {
    return EMOJI_MAP[match] || match;
  });
}

export function isEmojiShortcode(shortcode: string): boolean {
  const normalized = shortcode.startsWith(':') ? shortcode : `:${shortcode}:`;
  return normalized in EMOJI_MAP;
}

export function getEmoji(shortcode: string): string | null {
  const normalized = shortcode.startsWith(':') ? shortcode : `:${shortcode}:`;
  return EMOJI_MAP[normalized] || null;
}

export function listEmojiShortcodes(): string[] {
  return Object.keys(EMOJI_MAP).map(key => key.slice(1, -1));
}

export function searchEmoji(query: string): Array<{ shortcode: string; emoji: string }> {
  const lowerQuery = query.toLowerCase();
  return Object.entries(EMOJI_MAP)
    .filter(([key]) => key.toLowerCase().includes(lowerQuery))
    .map(([key, emoji]) => ({
      shortcode: key.slice(1, -1),
      emoji,
    }));
}
