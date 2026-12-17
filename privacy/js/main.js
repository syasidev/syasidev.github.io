/* 개인정보 처리방침: 다른 언어 본문과 '내 데이터 지우기' (2026-12-17) */
(function () {
  var L = Syasi.lang, $ = function (id) { return document.getElementById(id); };
  var ISSUES = 'https://github.com/syasidev/syasidev.github.io/issues';

  // ───────── 다른 언어 본문 (한국어는 index.html에 그대로) ─────────
  var DOC = {
    en: {
      crumb: 'Privacy Policy', title: 'Privacy Policy',
      html: '<h1>Privacy Policy</h1><p class="date">Effective December 17, 2026</p>' +
        '<div class="sum"><ul><li>Every game and tool works without signing up.</li><li>No ads, no ad tracking, no cookies. We never sell or hand over personal data.</li><li>The only things stored on a server are the nickname and records you post to the leaderboards, and, if you choose Google sign-in, your account and cloud save.</li><li>You can delete your data at any time with the buttons below.</li></ul></div>' +
        '<h2>1. Stored only on this device</h2><p>Game progress, best records, settings (theme, language), favorites and recently viewed items are kept in your browser\'s local storage. They are not sent to any server except in cases 2 and 3 below. You can remove them by clearing the site data in your browser or with the "Delete data on this device" button below. If you install the app, site files are kept in the browser cache so it opens offline.</p>' +
        '<h2>2. Leaderboards</h2><p>Once you set a leaderboard nickname, your best record for each game is posted whenever you visit the home page. An anonymous Google Firebase account (a random ID) is created for this, and the following is stored in Firebase (Firestore, Seoul region) and visible to everyone: your nickname, your best record per game and the time it was posted. Nothing is posted if you never set a nickname. Please do not use your real name or contact details as a nickname. Stage-clear games have no leaderboards.</p>' +
        '<h2>3. Google sign-in and cloud save (optional)</h2><p>If you sign in with Google, Firebase Authentication receives your Google account name, email address, profile photo and account ID. The name, email and photo are only used to show your account in the sign-in window and are not shown to others. While signed in, this site\'s saves (game saves, best records, favorites, etc.) are kept in your own space in Firestore so you can continue on other devices. Only you can read or write that space.</p>' +
        '<h2>4. Visitor and play counts</h2><p>We count visits per day and plays per game by adding one to a number. We do not store who visited or what device was used. Only the date of your last visit is noted on this device, so a second visit on the same day is not counted twice.</p>' +
        '<h2>5. Services we use</h2><ul><li><b>GitHub Pages</b> hosts the site. GitHub may keep access logs (such as IP addresses) for security.</li><li><b>Google Firebase</b> powers features 2–4 above (anonymous and Google accounts, data storage).</li><li><b>jsDelivr</b> serves the Pretendard font.</li></ul><p>Each service handles data under its own privacy policy.</p>' +
        '<h2>6. Retention and deletion</h2><p>Leaderboard records and cloud saves are kept until you delete them. You can delete them right away below.</p>' +
        '<div class="del" id="del"><b>Delete my data</b><div class="row"><button type="button" class="danger" id="delOnline">Delete my online data</button><button type="button" id="delLocal">Delete data on this device</button></div><p class="msg" id="delMsg">Online data: your leaderboard records, cloud save and account (game saves on this device stay). This device: all game progress and settings in this browser.</p></div>' +
        '<h2>7. Children</h2><p>Children under 14 should use the site with a parent or guardian. Every game can be played without Google sign-in.</p>' +
        '<h2>8. Contact and changes</h2><p>For questions or deletion requests, please open an issue in the <a href="' + ISSUES + '" rel="noopener">GitHub repository</a>. If this policy changes, this page will be updated with a new date.</p>'
    },
    ja: {
      crumb: 'プライバシーポリシー', title: 'プライバシーポリシー',
      html: '<h1>プライバシーポリシー</h1><p class="date">2026年12月17日から適用</p>' +
        '<div class="sum"><ul><li>会員登録なしで、すべてのゲームとツールを使えます。</li><li>広告・広告用トラッキング・クッキーは使いません。個人情報を売ったり他人に渡したりしません。</li><li>サーバーに保存されるのは、ランキングに送ったニックネームと記録、そしてGoogleログインを選んだときのアカウントとクラウド保存だけです。</li><li>下のボタンでいつでも自分のデータを消せます。</li></ul></div>' +
        '<h2>1. この端末だけに保存されるもの</h2><p>ゲームの進行、自己ベスト、設定(テーマ・言語)、お気に入り、最近見たものはブラウザのローカルストレージに保存されます。下の2・3の場合を除き、サーバーには送りません。ブラウザのサイトデータ削除、または下の「この端末の保存を消す」ボタンで消せます。アプリとして追加すると、オフラインでも開けるようにサイトのファイルをブラウザのキャッシュに保存します。</p>' +
        '<h2>2. みんなのランキング</h2><p>ランキング用のニックネームを決めると、それ以降ホーム画面に来るたびにゲームごとの自己ベストがランキングに送られます。このときGoogle Firebaseの匿名アカウント(ランダムな番号)が作られ、次の内容がFirebase(Firestore、ソウルリージョン)に保存されて誰でも見られます: ニックネーム、ゲームごとの自己ベスト、送った時刻。ニックネームを決めなければ何も送りません。ニックネームに本名や連絡先は使わないでください。ステージをクリアしていくゲームにはランキングがありません。</p>' +
        '<h2>3. Googleログインとクラウド保存(選んだときだけ)</h2><p>Googleでログインすると、Firebase AuthenticationがGoogleアカウントの名前、メールアドレス、プロフィール写真、アカウント番号を受け取ります。名前・メール・写真はログイン画面に自分のアカウントを表示するためだけに使い、他の人には見えません。ログイン中はこのサイトの保存(ゲームの保存・自己ベスト・お気に入りなど)をFirestoreの自分の場所に合わせておき、別の端末でも続きができます。その場所は本人だけが読み書きできます。</p>' +
        '<h2>4. 訪問者数とプレイ回数</h2><p>日ごとの訪問数とゲームごとのプレイ回数を、数字を1つずつ増やして数えます。誰が訪れたか、どの端末かは保存しません。同じ日の再訪問を数えないよう、この端末にだけ日付を記録します。</p>' +
        '<h2>5. 利用しているサービス</h2><ul><li><b>GitHub Pages</b>: サイトを公開している場所です。GitHubがセキュリティのためにアクセス記録(IPアドレスなど)を残すことがあります。</li><li><b>Google Firebase</b>: 上の2〜4の機能(匿名・Googleアカウント、データ保存)に使います。</li><li><b>jsDelivr</b>: フォント(Pretendard)を読み込みます。</li></ul><p>各サービスはそれぞれのプライバシーポリシーに従って情報を扱います。</p>' +
        '<h2>6. 保管と削除</h2><p>ランキングの記録とクラウド保存は、自分で消すまで保管します。下のボタンですぐに消せます。</p>' +
        '<div class="del" id="del"><b>自分のデータを消す</b><div class="row"><button type="button" class="danger" id="delOnline">オンラインのデータを消す</button><button type="button" id="delLocal">この端末の保存を消す</button></div><p class="msg" id="delMsg">オンラインのデータ: ランキングの記録、クラウド保存、アカウントを消します(この端末のゲーム保存は残ります)。この端末の保存: このブラウザのゲーム進行と設定をすべて消します。</p></div>' +
        '<h2>7. 子ども</h2><p>14歳未満の子どもは保護者と一緒に利用してください。Googleログインなしでもすべてのゲームで遊べます。</p>' +
        '<h2>8. お問い合わせと変更</h2><p>質問や削除の依頼は<a href="' + ISSUES + '" rel="noopener">GitHubリポジトリのIssues</a>にお寄せください。このポリシーが変わったときは、このページに日付とともにお知らせします。</p>'
    },
    zh: {
      crumb: '隐私政策', title: '隐私政策',
      html: '<h1>隐私政策</h1><p class="date">自2026年12月17日起生效</p>' +
        '<div class="sum"><ul><li>无需注册即可使用所有游戏和工具。</li><li>不使用广告、广告追踪和Cookie。绝不出售或向他人提供个人信息。</li><li>保存在服务器上的只有你提交到排行榜的昵称和记录，以及你选择Google登录时的账号和云存档。</li><li>你可以随时用下方按钮删除自己的数据。</li></ul></div>' +
        '<h2>1. 只保存在本设备上的内容</h2><p>游戏进度、最佳记录、设置(主题、语言)、收藏和最近浏览保存在浏览器的本地存储中。除下文第2、3条的情况外，不会发送到服务器。你可以通过清除浏览器的网站数据，或使用下方"删除本设备的存档"按钮来删除。安装为应用后，网站文件会保存在浏览器缓存中，以便离线打开。</p>' +
        '<h2>2. 排行榜</h2><p>设置排行榜昵称后，此后每次进入首页时，各游戏的最佳记录都会提交到排行榜。此时会创建一个Google Firebase匿名账号(随机编号)，以下内容会保存在Firebase(Firestore，首尔区域)中，所有人都能看到: 昵称、各游戏的最佳记录、提交时间。不设置昵称就不会提交任何内容。请不要用真实姓名或联系方式作为昵称。闯关类游戏没有排行榜。</p>' +
        '<h2>3. Google登录与云存档(仅在你选择时)</h2><p>使用Google登录后，Firebase Authentication会获得你Google账号的名字、电子邮箱、头像和账号编号。名字、邮箱和头像只用于在登录窗口显示你的账号，其他人看不到。登录期间，本网站的存档(游戏存档、最佳记录、收藏等)会同步到Firestore中属于你的空间，方便在其他设备上继续。只有你本人可以读写该空间。</p>' +
        '<h2>4. 访问人数与游玩次数</h2><p>我们按天统计访问次数、按游戏统计游玩次数，方式只是把数字加一。不保存是谁访问、用什么设备。为避免同一天重复计数，只在本设备上记下日期。</p>' +
        '<h2>5. 使用的服务</h2><ul><li><b>GitHub Pages</b>: 托管本网站。GitHub可能出于安全原因保留访问记录(如IP地址)。</li><li><b>Google Firebase</b>: 用于上述第2至4项功能(匿名与Google账号、数据存储)。</li><li><b>jsDelivr</b>: 加载字体(Pretendard)。</li></ul><p>各服务按照其各自的隐私政策处理信息。</p>' +
        '<h2>6. 保存期限与删除</h2><p>排行榜记录和云存档会一直保存，直到你删除为止。可以用下方按钮立即删除。</p>' +
        '<div class="del" id="del"><b>删除我的数据</b><div class="row"><button type="button" class="danger" id="delOnline">删除我的在线数据</button><button type="button" id="delLocal">删除本设备的存档</button></div><p class="msg" id="delMsg">在线数据: 删除排行榜记录、云存档和账号(本设备上的游戏存档会保留)。本设备的存档: 删除此浏览器中的所有游戏进度和设置。</p></div>' +
        '<h2>7. 儿童</h2><p>未满14岁的儿童请在监护人陪同下使用。不登录Google也能玩所有游戏。</p>' +
        '<h2>8. 联系与变更</h2><p>如有疑问或删除请求，请在<a href="' + ISSUES + '" rel="noopener">GitHub仓库的Issues</a>中留言。本政策如有变更，会在本页面注明日期并告知。</p>'
    }
  };
  var D = DOC[L];
  if (D) {
    $('doc').innerHTML = D.html;
    $('crumb').textContent = D.crumb;
    document.title = D.title + ' · ' + Syasi.t('케모미미 프렌즈', 'Kemomimi Friends');
    var bn = document.querySelector('.brand-name'); if (bn) bn.textContent = Syasi.t('케모미미 프렌즈', 'Kemomimi Friends');
  }

  // ───────── 내 데이터 지우기 ─────────
  var T = function (ko, en, ja, zh) { return Syasi.t(ko, en, ja, zh); };
  var msg = function (t) { $('delMsg').textContent = t; };
  var A = window.KemoAuth;
  function del(url, token) { return fetch(url, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } }).then(function (r) { if (!r.ok && r.status !== 404) throw new Error(r.status); }); }
  // 클라우드 저장 문서 전부 지우기
  function wipeCloud(a) {
    var names = [];
    function page(tok) {
      return fetch(A.DB + '/users/' + a.uid + '/data?pageSize=300&mask.fieldPaths=at' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''), { headers: { Authorization: 'Bearer ' + a.token } })
        .then(function (r) { return r.json(); })
        .then(function (d) { (d.documents || []).forEach(function (x) { names.push(x.name); }); return d.nextPageToken ? page(d.nextPageToken) : null; });
    }
    return page().then(function () {
      var chunks = []; for (var i = 0; i < names.length; i += 400) chunks.push(names.slice(i, i + 400));
      return chunks.reduce(function (p, c) {
        return p.then(function () { return A.post(A.DB + ':commit', { writes: c.map(function (n) { return { delete: n }; }) }, a.token); });
      }, Promise.resolve());
    }).then(function () { return names.length; });
  }
  function boardIds() {
    var ids = {};
    try { Object.keys(JSON.parse(localStorage.getItem('syasidev:lb-sent')) || {}).forEach(function (g) { ids[g] = 1; }); } catch (e) {}
    (window.CATALOG ? CATALOG.items : []).forEach(function (it) { if (it.best || it.bestKey) ids[it.href.split('/')[1]] = 1; });
    return Object.keys(ids);
  }
  function clearAccountKeys() {
    ['syasidev:lb-auth', 'syasidev:lb-sent', 'syasidev:lb-name', 'syasidev:cloud'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
  }

  $('delOnline').addEventListener('click', function () {
    var cur = A && A.current();
    if (!cur) { msg(T('이 기기에는 지울 온라인 데이터가 없어요. 다른 기기에서 구글로 로그인했다면 그 계정으로 로그인한 뒤 눌러 주세요.', 'There is no online data for this device. If you signed in with Google elsewhere, sign in with that account first.', 'この端末には消すオンラインデータがありません。別の端末でGoogleログインした場合は、そのアカウントでログインしてから押してください。', '本设备没有可删除的在线数据。如果你在其他设备上用Google登录过，请先登录该账号再点。')); return; }
    if (!window.confirm(T('순위 기록, 클라우드 저장, 계정을 지울까요? 되돌릴 수 없어요.', 'Delete your leaderboard records, cloud save and account? This cannot be undone.', 'ランキングの記録、クラウド保存、アカウントを消しますか? 元に戻せません。', '要删除排行榜记录、云存档和账号吗? 此操作无法撤销。'))) return;
    var btns = document.querySelectorAll('#del button'); btns.forEach(function (b) { b.disabled = true; });
    msg(T('지우는 중…', 'Deleting…', '削除中…', '正在删除…'));
    if (window.KemoCloud) try { KemoCloud.stop(); } catch (e) {}
    var fails = 0, cloudN = 0;
    A.token(false).then(function (a) {
      var boards = Promise.all(boardIds().map(function (g) { return del(A.DB + '/boards/' + g + '/scores/' + a.uid, a.token).catch(function () { fails++; }); }));
      var cloud = a.google ? wipeCloud(a).then(function (n) { cloudN = n; }, function () { fails++; }) : Promise.resolve();
      return Promise.all([boards, cloud]).then(function () {
        return A.post('https://identitytoolkit.googleapis.com/v1/accounts:delete?key=' + A.KEY, { idToken: a.token })
          .catch(function (e) { if (!/USER_NOT_FOUND/.test(e.message)) fails++; });
      });
    }).catch(function () { fails++; }).then(function () {
      clearAccountKeys();
      if (fails) msg(T('일부를 지우지 못했어요. 인터넷 연결을 확인하고 다시 로그인한 뒤 한 번 더 눌러 주세요. 그래도 안 되면 GitHub Issues로 알려 주세요.', 'Some data could not be deleted. Check your connection, sign in again and retry. If it still fails, let us know on GitHub Issues.', '一部を消せませんでした。接続を確認し、もう一度ログインしてから押してください。それでもだめならGitHubのIssuesで教えてください。', '部分数据未能删除。请检查网络，重新登录后再试一次。仍然不行的话请在GitHub Issues告诉我们。'));
      else msg(T('다 지웠어요. 이 기기의 게임 저장은 그대로 남아 있어요.', 'All deleted. Game saves on this device are kept.', 'すべて消しました。この端末のゲーム保存はそのまま残っています。', '已全部删除。本设备上的游戏存档仍然保留。') + (cloudN ? ' (' + cloudN + ')' : ''));
      btns.forEach(function (b) { b.disabled = false; });
      window.dispatchEvent(new Event('kemoauth:change'));
    });
  });

  $('delLocal').addEventListener('click', function () {
    var g = A && A.isGoogle();
    if (!window.confirm(T('이 브라우저의 게임 진행과 설정을 모두 지울까요? 되돌릴 수 없어요.', 'Delete all game progress and settings in this browser? This cannot be undone.', 'このブラウザのゲーム進行と設定をすべて消しますか? 元に戻せません。', '要删除此浏览器中的所有游戏进度和设置吗? 此操作无法撤销。') +
      (g ? '\n' + T('(클라우드 저장은 남아 있어서 다시 로그인하면 돌아와요.)', '(Your cloud save stays, so it comes back when you sign in again.)', '(クラウド保存は残るので、もう一度ログインすれば戻ります。)', '(云存档仍保留，重新登录后即可恢复。)') : ''))) return;
    if (window.KemoCloud) try { KemoCloud.stop(); } catch (e) {}
    if (window.__kemoCloud) window.__kemoCloud.block = true; // 떠나는 중에 다시 쓰지 않게
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) {}
    msg(T('이 기기의 저장을 지웠어요.', 'Data on this device was deleted.', 'この端末の保存を消しました。', '已删除本设备的存档。'));
    setTimeout(function () { location.reload(); }, 900);
  });
})();
