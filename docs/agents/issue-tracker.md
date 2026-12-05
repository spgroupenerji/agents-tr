# Sorun Takibi: GitHub

Bu deponun sorunları ve spesifikasyonları GitHub Issues'ta yaşar. Tüm işlemler `gh` CLI ile yapılır.

## Kurallar

- **Sorun oluştur**: `gh issue create --title "..." --body "..."`. Çok satırlı gövde için heredoc kullan.
- **Sorun oku**: `gh issue view <numara> --json number,title,body,labels,comments`.
- **Sorunları listele**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'`; uygun `--label` ve `--state` süzgeçleriyle.
- **Sorunu üst soruna alt sorun yap**: `gh issue create --parent <üst> ...` veya sonradan `gh issue edit <üst> --add-sub-issue <alt>` (`gh` 2.94+). Eski `gh`: `gh api --method POST repos/<sahip>/<depo>/issues/<üst>/sub_issues -F sub_issue_id=<alt-veritabanı-id>`. Alt sorun desteği yoksa alt sorunun gövdesinin başına `Part of #<üst>` yaz.
- **Engelleme**: GitHub'ın yerel sorun bağımlılıkları, arayüzde görünen kanonik temsildir. Bağı `gh issue create --blocked-by <n>,<n> ...` veya `gh issue edit <alt> --add-blocked-by <engelleyici>` ile ekle (`gh` 2.94+). Eski `gh`: `gh api --method POST repos/<sahip>/<depo>/issues/<alt>/dependencies/blocked_by -F issue_id=<engelleyici-veritabanı-id>`; `<engelleyici-veritabanı-id>` engelleyicinin sayısal **veritabanı id**'sidir (`gh api repos/<sahip>/<depo>/issues/<n> --jq .id`), `#numara` veya `node_id` değil. Bağımlılık yoksa alt sorunun gövdesinin başına `Blocked by: #<n>, #<n>` satırı yaz. Bir bilet, tüm engelleyicileri kapandığında açılmış sayılır.
- **Açık engelleyici sayısı**: `gh api repos/<sahip>/<depo>/issues/<n> --jq .issue_dependencies_summary.blocked_by` (yalnız açık engelleyiciler; 0 ise başlanabilir). `gh issue view <n> --json blockedBy` kapalı engelleyicileri de listeler; süz: `--jq '[.blockedBy.nodes[] | select(.state == "OPEN")] | length'`.
- **Soruna yorum yaz**: `gh issue comment <numara> --body "..."`
- **Etiket ekle / kaldır**: `gh issue edit <numara> --add-label "..."` / `--remove-label "..."`
- **Kapat**: Açıklamayı `gh issue comment <numara> --body "..."` ile yaz, sonra `gh issue close <numara>`. Zaten kapalı bir sorunda `gh issue close --comment` yorumu düşürür ama çıkış kodu 0'dır.

Depoyu `git remote -v`'den çıkar; `gh`, klon içinde çalıştırıldığında bunu kendisi yapar.

Sorunları yalnız kullanıcının kendi deposuna aç. Kullanıcı sahibi değilse `mattpocock/skills` deposuna (bu becerilerin geldiği depo) sorun açma. Çatallanmış (fork) bir depoda `gh` varsayılan olarak üst depoyu (upstream) seçebilir; oturumun ilk `gh issue create` çağrısından önce hedefi `gh repo view --json nameWithOwner` ile denetle ve kullanıcının deposu değilse kullanıcıyla doğrula.

## Triage yüzeyi olarak pull request'ler

**PRs as a request surface: no.** _(Bu depo harici PR'ları özellik isteği sayıyorsa `yes` yap; `/triage` bu bayrağı okur.)_

`yes` iken PR'lar aynı etiket ve durumlardan geçer; `gh pr` karşılıkları:

- **PR oku**: `gh pr view <numara>`, sonra `gh pr view <numara> --comments` (TTY dışında `--comments` yalnız yorumları basar, gövdeyi değil) ve fark için `gh pr diff <numara>`.
- **Triage için harici PR'ları listele**: `gh api --paginate 'repos/{owner}/{repo}/pulls?state=open' --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.
- **Yorum / etiket / kapat**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

GitHub sorunlar ve PR'lar için tek numara uzayı kullanır; çıplak `#42` ikisinden biri olabilir: `gh pr view 42` ile çöz, olmazsa `gh issue view 42`.

## Bir beceri "sorun takibine yayımla" dediğinde

Bir GitHub sorunu oluştur.

## Bir beceri "ilgili bileti getir" dediğinde

Yukarıdaki **Sorun oku** gibi oku.

## Yol bulma (wayfinder) işlemleri

`/wayfinder` kullanır. **Harita**, alt sorunları bilet olan tek bir sorundur.

- **Harita**: `wayfinder:map` etiketli tek sorun; Notlar / Alınan kararlar / Sis gövdesini taşır. `gh issue create --label wayfinder:map`.
- **Alt bilet**: haritaya GitHub alt sorunu olarak bağlanan sorun (yukarıdaki **Alt sorun** maddesi). Alt sorun desteği yoksa alt sorunu harita gövdesindeki görev listesine ekle ve alt sorunun gövdesinin başına `Part of #<harita>` yaz. Etiketler: `wayfinder:<tür>` (`research`/`prototype`/`grilling`/`task`). Sahiplenilen bilet sürücü geliştiriciye atanır.
- **Engelleme**: yukarıdaki **Engelleme** maddesine bak.
- **Sınır (frontier) sorgusu**: haritanın atanmamış ve açık engelleyicisi olmayan açık alt sorunlarını harita sırasıyla listele; ilki kazanır. `gh api --paginate repos/{owner}/{repo}/issues/<harita>/sub_issues --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and .issue_dependencies_summary.blocked_by == 0) | "#\(.number) \(.title)"'`. Alt sorun desteği yoksa çocukları haritanın görev listesinden oku; atanmış olanları ve `Blocked by` satırında açık sorun taşıyanları düşür.
- **Sahiplen**: `gh issue edit <n> --add-assignee @me`; oturumun ilk yazma işlemi.
- **Çöz**: `gh issue comment <n> --body "<yanıt>"`, sonra `gh issue close <n>`, sonra haritanın Alınan kararlar bölümüne bağlam işaretçisi (gist + bağlantı) ekle.
