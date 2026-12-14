/*
 * スマホ審判（バドミントン） 得点・サーブ判定・ゲーム終了判定ロジック
 * 画面（DOM）には一切触れない。企画書 第6章のルール仕様に準拠。
 *
 *  - 1ゲーム21点、2点差。29-29 からは30点目を取った側の勝ち
 *  - 2ゲーム先取
 *  - ラリーに勝った側に1点、次のサーブもその側
 *  - サーブ側の得点が偶数なら右、奇数なら左のコートから
 *  - ダブルス: サーブ側がラリーに勝ったときだけ、その2人が左右を入れ替える
 *  - レシーバーはサーバーと同じ名前のコート（対角）に立つ選手
 *  - 各ゲームは 0-0、前ゲームの勝者がサーブ、選手の位置は初期化（1人目が右）
 *  - 先に11点に達したらインターバル60秒。最終ゲームではこのときコート交代
 *  - ゲーム終了ごとにコート交代、ゲーム間のインターバル120秒
 *
 * 追加ルール（どれも省略すれば上の公式ルールのまま）
 *  - ルール選択（2-4）: 21点 / 15点 / 11点、3ゲームマッチ / 1ゲームマッチ
 *  - ハンデ（13.1-3）: 各ゲームを指定の点数から始める。終了の判定は変えない
 *  - 風の日（13.4）: 先にリードした側の得点が5点ごとにコート交代（最終ゲームの11点交代の代わり）
 *
 * 状態はイミュータブル。各関数は新しい state を返す。
 * ブラウザでは window.BadmintonScoring、Node では require() で使う。
 * badminton_referee.html にはこのファイルが埋め込まれている（npm run build で同期）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BadmintonScoring = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULT_RULES = { pointsToWin: 21, gamesToWin: 2, intervalSeconds: 60, gameIntervalSeconds: 120, windChangeEvery: 0 };
  var TEAM_LETTERS = ['A', 'B'];
  /** 点数ごとの上限（延長の終わり）。15点は21点、11点は15点まで */
  var CAPS = { 21: 30, 15: 21, 11: 15 };
  var MAX_HANDICAP = 10;

  function normalizeRules(rules) {
    var r = Object.assign({}, DEFAULT_RULES, rules || {});
    if (r.cap == null) r.cap = CAPS[r.pointsToWin] || r.pointsToWin + 9;      // 21 → 30
    if (r.intervalAt == null) r.intervalAt = Math.ceil(r.pointsToWin / 2);     // 21 → 11
    return r;
  }

  /** ルール選択（2-4）。points: 21|15|11、games: 3（2ゲーム先取）|1 */
  function rulesFor(points, games, extra) {
    var pts = CAPS[points] ? Number(points) : 21;
    return normalizeRules(Object.assign({ pointsToWin: pts, gamesToWin: Number(games) === 1 ? 1 : 2 }, extra || {}));
  }

  /** 表示用: 「21点・3ゲームマッチ」 */
  function ruleLabel(rules) {
    var r = normalizeRules(rules);
    return r.pointsToWin + '点・' + (r.gamesToWin === 1 ? '1ゲームマッチ' : (r.gamesToWin * 2 - 1) + 'ゲームマッチ');
  }

  function normalizeHandicap(h) {
    return [0, 1].map(function (t) {
      var v = Math.floor(Number(h && h[t]) || 0);
      return Math.max(0, Math.min(MAX_HANDICAP, v));
    });
  }

  function other(t) { return t === 0 ? 1 : 0; }
  function courtFor(score) { return score % 2 === 0 ? 'right' : 'left'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /** スコアでゲームが決着していれば勝者(0|1)、未決着なら null */
  function gameWinner(score, rules) {
    rules = normalizeRules(rules);
    for (var t = 0; t < 2; t++) {
      var a = score[t], b = score[other(t)];
      if (a >= rules.cap) return t;
      if (a >= rules.pointsToWin && a - b >= 2) return t;
    }
    return null;
  }

  function playerCount(type) { return type === 'doubles' ? 2 : 1; }

  function cleanName(name) {
    return (name == null ? '' : String(name)).replace(/\s+/g, ' ').trim().slice(0, 20);
  }

  function normalizeTeams(type, teams) {
    var n = playerCount(type);
    return [0, 1].map(function (t) {
      var src = (teams && teams[t] && teams[t].players) || [];
      var players = [];
      for (var i = 0; i < n; i++) players.push(cleanName(src[i]));
      return { players: players };
    });
  }

  function initialCourts() {
    // 選手 0 が右、選手 1 が左（シングルスは 0 のみ）
    return [{ right: 0, left: 1 }, { right: 0, left: 1 }];
  }

  /**
   * 試合を作る。
   * setup = {
   *   type: 'singles' | 'doubles',
   *   firstServingTeam: 0 | 1,                         // 省略時 0
   *   teams: [{ players: ['名前', ...] }, ...],        // 省略・空欄可（A1 などで表示）
   *   rules: { pointsToWin, gamesToWin, cap, intervalAt, intervalSeconds,
   *            gameIntervalSeconds（ゲーム間。0 でなし）,
   *            windChangeEvery（5 なら5点ごとにコート交代。0 でなし） },  // 省略可
   *   handicap: [Aの開始点, Bの開始点]                    // 省略可（0〜10）
   * }
   */
  function createMatch(setup) {
    setup = setup || {};
    if (setup.type !== 'singles' && setup.type !== 'doubles') {
      throw new Error('type は singles か doubles を指定してください');
    }
    var first = setup.firstServingTeam == null ? 0 : setup.firstServingTeam;
    if (first !== 0 && first !== 1) throw new Error('firstServingTeam は 0 か 1 です');
    var rules = normalizeRules(setup.rules);
    var handicap = normalizeHandicap(setup.handicap);
    if (handicap[0] >= rules.pointsToWin - 1 || handicap[1] >= rules.pointsToWin - 1) {
      throw new Error('ハンデが大きすぎます');
    }
    return {
      version: 1,
      type: setup.type,
      rules: rules,
      teams: normalizeTeams(setup.type, setup.teams),
      handicap: handicap,     // 各ゲームの開始点
      games: [],              // 終わったゲーム [{ score:[a,b], winner }]
      gameNumber: 1,
      score: handicap.slice(),
      windMark: 0,            // 風の日のコート交代を最後に行った得点
      courts: initialCourts(),
      server: { team: first, player: 0 },
      endsSwapped: false,     // チームAが最初と反対のコートにいるか
      intervalDone: false,
      status: 'playing',      // 'playing' | 'matchOver'
      matchWinner: null,
      lastEvent: { type: 'start' }
    };
  }

  function winsCount(state) {
    var w = [0, 0];
    state.games.forEach(function (g) { w[g.winner]++; });
    return w;
  }

  /** 今のゲームが最終ゲーム（両者あと1ゲームで勝ち）か */
  function isDecidingGame(state) {
    var w = winsCount(state), need = state.rules.gamesToWin - 1;
    return w[0] === need && w[1] === need;
  }

  /** team が次の1点で取るもの: 'match' | 'game' | null */
  function pointFor(state, team) {
    if (state.status !== 'playing') return null;
    var trial = state.score.slice();
    trial[team]++;
    if (gameWinner(trial, state.rules) !== team) return null;
    return winsCount(state)[team] + 1 >= state.rules.gamesToWin ? 'match' : 'game';
  }

  /** team(0|1) がラリーに勝った */
  function rallyWon(state, team) {
    if (team !== 0 && team !== 1) throw new Error('team は 0 か 1 です');
    if (state.status !== 'playing') throw new Error('試合は終了しています');

    var s = clone(state);
    s.score[team]++;

    if (state.server.team === team) {
      // サーブ側の得点: 同じサーバーのまま。ダブルスは2人が左右を入れ替える
      var c = s.courts[team];
      if (s.type === 'doubles') s.courts[team] = { right: c.left, left: c.right };
    } else {
      // レシーブ側の得点: サーブ権が移る。誰も動かず、得点の偶奇の側にいる選手がサーバー
      s.server = { team: team, player: s.courts[team][courtFor(s.score[team])] };
      if (s.type === 'singles') s.server.player = 0;
    }

    var winner = gameWinner(s.score, s.rules);
    if (winner !== null) {
      var finished = { score: s.score.slice(), winner: winner };
      s.games.push(finished);
      var wins = winsCount(s);
      if (wins[winner] >= s.rules.gamesToWin) {
        s.status = 'matchOver';
        s.matchWinner = winner;
        s.lastEvent = { type: 'matchEnd', team: team, winner: winner, gameScore: finished.score, gamesWon: wins };
        return s;
      }
      // 次のゲームへ: 0-0、勝者がサーブ、位置は初期化、コート交代
      s.gameNumber++;
      s.score = (s.handicap || [0, 0]).slice();
      s.windMark = 0;
      s.courts = initialCourts();
      s.server = { team: winner, player: 0 };
      s.endsSwapped = !s.endsSwapped;
      s.intervalDone = false;
      s.lastEvent = { type: 'gameEnd', team: team, winner: winner, gameScore: finished.score, gamesWon: wins, changeEnds: true };
      return s;
    }

    var ev = { type: 'point', team: team, interval: false, changeEnds: false };
    var wind = s.rules.windChangeEvery > 0;
    if (!s.intervalDone && s.score[team] === s.rules.intervalAt) {
      s.intervalDone = true;
      ev.interval = true;
      if (isDecidingGame(s) && !wind) {
        s.endsSwapped = !s.endsSwapped;
        ev.changeEnds = true;
      }
    }
    if (wind) {
      // ハンデを除いた、このゲームで取った点の多いほうが N の倍数に届いたら交代
      var h = s.handicap || [0, 0];
      var lead = Math.max(s.score[0] - h[0], s.score[1] - h[1]);
      var mark = Math.floor(lead / s.rules.windChangeEvery) * s.rules.windChangeEvery;
      if (mark > (s.windMark || 0)) {
        s.windMark = mark;
        s.endsSwapped = !s.endsSwapped;
        ev.changeEnds = true;
        ev.wind = true;
      }
    }
    s.lastEvent = ev;
    return s;
  }

  /** 表示用の選手名（未登録なら A1 / A2、シングルスは A） */
  function playerName(state, team, idx) {
    var name = state.teams[team].players[idx];
    if (name) return name;
    return TEAM_LETTERS[team] + (state.type === 'doubles' ? idx + 1 : '');
  }

  /** 表示用のチーム名（未登録なら Aチーム、登録済みなら「山田・佐藤」） */
  function teamName(state, team) {
    var ps = state.teams[team].players;
    if (!ps.some(function (p) { return p; })) return TEAM_LETTERS[team] + 'チーム';
    return ps.map(function (_, i) { return playerName(state, team, i); }).join('・');
  }

  /** 選手名を変更（試合の途中でも可。点数や位置は変わらない） */
  function renamePlayers(state, teams) {
    var s = clone(state);
    s.teams = normalizeTeams(s.type, teams);
    return s;
  }

  /** 現在のサーブ情報 */
  function serveInfo(state) {
    var st = state.server.team, rt = other(st);
    var court = courtFor(state.score[st]);
    var server = state.server.player;
    var receiver = state.type === 'doubles' ? state.courts[rt][court] : 0;
    return {
      servingTeam: st,
      receivingTeam: rt,
      server: server,
      receiver: receiver,
      serverName: playerName(state, st, server),
      receiverName: playerName(state, rt, receiver),
      court: court,                               // 'right' | 'left'
      courtLabel: court === 'right' ? '右' : '左'
    };
  }

  /** チームの右・左コートにいる選手 index（ダブルス用） */
  function positions(state, team) {
    var serving = state.server.team;
    if (state.type === 'singles') {
      var c = courtFor(state.score[serving]);
      return { right: c === 'right' ? 0 : null, left: c === 'left' ? 0 : null };
    }
    return { right: state.courts[team].right, left: state.courts[team].left };
  }

  /*
   * コール文（音声と画面表示で共通）。
   * 状況 → 文言の対応表。声キャラ（13.1）はこの表を差し替えるだけで言い回しを変えられる。
   */
  var CALLS = {
    start: function (p) { return [p.server + 'のサーブ', 'ラブオール、プレー']; },
    score: function (p) { return [p.say(p.serverScore) + ' ' + p.say(p.receiverScore)]; },
    all: function (p) { return [p.say(p.serverScore) + ' オール']; },
    deuce: function () { return ['デュース']; },
    gamePoint: function (p) { return ['ゲームポイント', p.team]; },
    matchPoint: function (p) { return ['マッチポイント', p.team]; },
    interval: function (p) { return ['インターバル、' + p.seconds + '秒']; },
    changeEnds: function () { return ['チェンジエンド。コートを交代してください']; },
    game: function (p) {
      var out = ['ゲーム、' + p.winner, 'ゲームカウント ' + p.gamesWon[0] + ' 対 ' + p.gamesWon[1],
                 'コートを交代してください'];
      // インターバルがあれば、ラブオールのコールはインターバル明けに行う
      return out.concat(p.seconds > 0 ? ['インターバル、' + p.seconds + '秒'] : [p.server + 'のサーブ。ラブオール、プレー']);
    },
    intervalEnd: function () { return ['インターバル終了']; },
    play: function () { return ['プレー']; },
    match: function (p) { return ['ゲーム、' + p.winner, 'マッチ、' + p.winner + 'の勝利です', 'お疲れさまでした']; },
    sayNumber: function (n) { return n === 0 ? 'ラブ' : String(n); }
  };

  /*
   * 声キャラ（13.1-1）。CALLS の一部を差し替えるだけ。点数・チーム名・ゲームポイントの中身は同じで、言い回しだけ変わる。
   */
  var VOICE_CHARS = {
    normal: { label: '通常', dict: {} },
    kansai: {
      label: '関西弁',
      dict: {
        start: function (p) { return [p.server + 'のサーブからいくで', 'ラブオール、プレーや']; },
        score: function (p) { return [p.say(p.serverScore) + ' ' + p.say(p.receiverScore) + 'や']; },
        all: function (p) { return [p.say(p.serverScore) + ' オールやで']; },
        deuce: function () { return ['デュースや！ここからが勝負やで']; },
        gamePoint: function (p) { return ['ゲームポイントや', p.team + '、あと1点やで']; },
        matchPoint: function (p) { return ['マッチポイントや！', p.team + '、あと1点で勝ちやで']; },
        interval: function (p) { return ['インターバルや、' + p.seconds + '秒休憩しよか']; },
        changeEnds: function () { return ['チェンジエンドや。コート替わってな']; },
        game: function (p) {
          var out = ['ゲームや、' + p.winner + 'が取ったで', 'ゲームカウント ' + p.gamesWon[0] + ' 対 ' + p.gamesWon[1],
                     'コート替わってな'];
          return out.concat(p.seconds > 0 ? ['インターバル、' + p.seconds + '秒や'] : [p.server + 'のサーブ。ラブオール、プレーや']);
        },
        intervalEnd: function () { return ['インターバル終わりや']; },
        play: function () { return ['ほな、プレー']; },
        match: function (p) { return ['ゲームや、' + p.winner, 'マッチ、' + p.winner + 'の勝ちや！', 'おつかれさん']; }
      }
    },
    jikkyo: {
      label: '実況風',
      dict: {
        start: function (p) { return ['さあ、試合開始です！', p.server + 'のサーブから', 'ラブオール、プレー！']; },
        score: function (p) { return [p.say(p.serverScore) + ' 対 ' + p.say(p.receiverScore) + '！']; },
        all: function (p) { return [p.say(p.serverScore) + ' オール！譲りません！']; },
        deuce: function () { return ['デュース！勝負は延長戦へ！']; },
        gamePoint: function (p) { return ['ここでゲームポイント！', p.team + '、あと1点！']; },
        matchPoint: function (p) { return ['ついにマッチポイント！', p.team + '、勝利まであと1点！']; },
        interval: function (p) { return ['ここでインターバル、' + p.seconds + '秒です']; },
        changeEnds: function () { return ['チェンジエンド！コートを交代します']; },
        game: function (p) {
          var out = ['ゲーム！このゲームは' + p.winner + 'が奪いました！', 'ゲームカウント ' + p.gamesWon[0] + ' 対 ' + p.gamesWon[1],
                     'コートを交代します'];
          return out.concat(p.seconds > 0 ? ['インターバル、' + p.seconds + '秒'] : [p.server + 'のサーブで再開！ラブオール、プレー！']);
        },
        intervalEnd: function () { return ['インターバル明け！']; },
        play: function () { return ['プレー！']; },
        match: function (p) { return ['ゲーム！', 'マッチ！' + p.winner + 'の勝利です！', '両チームに拍手を！']; }
      }
    }
  };
  function voiceDict(name) { return (VOICE_CHARS[name] || VOICE_CHARS.normal).dict; }

  /** 直前の出来事に対するコールを文の配列で返す */
  function callPhrases(state, dict) {
    var d = Object.assign({}, CALLS, dict || {});
    var ev = state.lastEvent || { type: 'start' };
    var p = { say: d.sayNumber };
    if (ev.type === 'start') {
      return d.start({ server: teamName(state, state.server.team) });
    }
    if (ev.type === 'matchEnd') {
      return d.match({ winner: teamName(state, ev.winner), gamesWon: ev.gamesWon });
    }
    if (ev.type === 'gameEnd') {
      return d.game({ winner: teamName(state, ev.winner), gamesWon: ev.gamesWon,
                      server: teamName(state, state.server.team), seconds: state.rules.gameIntervalSeconds });
    }
    var out = [];
    if (ev.interval) out = out.concat(d.interval({ seconds: state.rules.intervalSeconds }));
    if (ev.changeEnds) out = out.concat(d.changeEnds({}));
    var st = state.server.team;
    p.serverScore = state.score[st];
    p.receiverScore = state.score[other(st)];
    if (p.serverScore === p.receiverScore) {
      out = out.concat(p.serverScore === state.rules.pointsToWin - 1 ? d.deuce(p) : d.all(p));
    } else {
      out = out.concat(d.score(p));
    }
    // サーブ側から先に。29-29 は両方にゲーム（マッチ）ポイント
    [st, other(st)].forEach(function (t) {
      var kind = pointFor(state, t);
      if (kind === 'match') out = out.concat(d.matchPoint({ team: teamName(state, t) }));
      if (kind === 'game') out = out.concat(d.gamePoint({ team: teamName(state, t) }));
    });
    return out;
  }

  /**
   * 今の点数のコール（取り消し・再開・インターバル明け用）。インターバル等の案内は繰り返さない。
   * afterInterval: true なら「インターバル終了 … プレー」をつける
   */
  function currentCall(state, dict, afterInterval) {
    var d = Object.assign({}, CALLS, dict || {});
    var out = afterInterval ? d.intervalEnd({}) : [];
    if (state.status !== 'playing') return callPhrases(state, dict);
    var h = state.handicap || [0, 0];
    if (state.score[0] === h[0] && state.score[1] === h[1]) {
      return out.concat(callPhrases(Object.assign({}, state, { lastEvent: { type: 'start' } }), dict));
    }
    out = out.concat(callPhrases(Object.assign({}, state, { lastEvent: { type: 'point' } }), dict));
    return afterInterval ? out.concat(d.play({})) : out;
  }

  /*
   * 取り消し（無制限）つきの審判。点ごとに状態のスナップショットを積む。
   */
  function Referee(state, past) {
    this.state = state;
    this.past = past || [];
  }
  Referee.create = function (setup) { return new Referee(createMatch(setup)); };
  Referee.prototype.rally = function (team) {
    var next = rallyWon(this.state, team);
    this.past = this.past.concat([this.state]);
    this.state = next;
    return next;
  };
  Referee.prototype.canUndo = function () { return this.past.length > 0; };
  Referee.prototype.undo = function () {
    if (!this.past.length) return this.state;
    this.state = this.past[this.past.length - 1];
    this.past = this.past.slice(0, -1);
    return this.state;
  };
  /** 名前変更は取り消しで戻らないよう、過去のスナップショットにも反映する */
  Referee.prototype.rename = function (teams) {
    this.state = renamePlayers(this.state, teams);
    var t = this.state.teams;
    this.past = this.past.map(function (s) { var c = clone(s); c.teams = clone(t); return c; });
    return this.state;
  };
  Referee.prototype.toJSON = function () { return { state: this.state, past: this.past }; };
  Referee.fromJSON = function (data) {
    if (!data || !data.state || !data.state.teams || !Array.isArray(data.state.score)) {
      throw new Error('保存データが壊れています');
    }
    return new Referee(data.state, Array.isArray(data.past) ? data.past : []);
  };

  return {
    DEFAULT_RULES: DEFAULT_RULES,
    MAX_HANDICAP: MAX_HANDICAP,
    CALLS: CALLS,
    VOICE_CHARS: VOICE_CHARS,
    voiceDict: voiceDict,
    normalizeRules: normalizeRules,
    rulesFor: rulesFor,
    ruleLabel: ruleLabel,
    gameWinner: gameWinner,
    createMatch: createMatch,
    rallyWon: rallyWon,
    pointFor: pointFor,
    winsCount: winsCount,
    isDecidingGame: isDecidingGame,
    serveInfo: serveInfo,
    positions: positions,
    playerName: playerName,
    teamName: teamName,
    renamePlayers: renamePlayers,
    callPhrases: callPhrases,
    currentCall: currentCall,
    Referee: Referee
  };
});
