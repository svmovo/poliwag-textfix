# Poliwag Text Fix

By svmovo

Chrome extension. Paste text in the popup, the corrected text appears instantly and is copied automatically, so you can paste it straight back into Poliwag.

## Rules applied
- Comma after an "آآآ" filler is removed (the filler stays).
- Dashes (-) are removed.
- بالضبط becomes بالظبط.
- والَّا becomes ولا.
- Feminine kasra at the end of a word becomes ياء: انتِ becomes انتي, كنتِ becomes كنتي, شربتِ becomes شربتي.
- Only period, comma and question mark are kept. ! : ; quotes, brackets and other symbols are removed (! becomes a period, : and ; become a comma).
- Repeated marks become one. A period never follows a question mark.
- The question mark is always the Arabic ؟. The comma stays ,

## Install
1. Download the latest zip from the Releases page (it includes the icon files, which are not in the source view here) and unzip it.
2. Open chrome://extensions and turn on Developer mode.
3. Load unpacked and choose the folder that contains manifest.json.

The text you fix never leaves the machine: the fixer is fixed rules, no AI, no network. Two things do use the network, both only when you press them: Add Topics sends the unit text (text only, never audio) to the AI provider you configured, and the mic bubble sends your own voice to Chrome's speech service, because Chrome has no on-device Arabic recognizer. Nothing from the page's audio ever reaches the mic.

## v1.4
Added a key (default 4; a second key such as F1 can be chosen in the popup, but Chrome may keep F1 for its own help page) that plays or pauses all channels together. Configurable in the popup like the channel keys. By svmovo.

## v1.5
A panel at the top of the Poliwag page: type the segment number, press Fix (or Enter) to see the corrected text, then press Replace to write it into the segment. Only the fixed rules are applied, no AI. The panel can be collapsed or hidden from the popup. By svmovo.

## Downloads
Ready-to-install zips are on the Releases page: https://github.com/svmovo/poliwag-textfix/releases

## v1.6
The panel works as a flow: type a segment number and press Search (or Enter), the segment text appears already corrected. Press Replace to write it, then Next to load the following segment, corrected the same way. Playback keys are fixed per channel: 1 = channel 0, 2 = channel 1, 3 = channel 2, 4 = play/pause all (all changeable in the popup). By svmovo.

## v1.8.0
Number keys never type on the annotate page. 1/2/4 keep their play/mute jobs; any other digit (row or numpad) pauses or resumes the audio. The N° box in the bar still accepts digits. By svmovo

## v1.9.0
Repeated dots (..., ....) become one dot. Tashkeel (fatha, damma, kasra, tanwin, shadda, sukun, dagger alif) and tatweel are removed. Hamza letters stay as written; set HAMZA_MODE to strip in fix.js to turn them into plain letters. By svmovo

## v1.10.0
A pronoun ending written separately is joined to the word before it: هقول لك becomes هقولك, هاقول لك becomes هقولك, قال لي becomes قالي, جاب لنا becomes جابلنا (pattern only, no word list). Not joined after function words, definite nouns (ال), words ending in ة, number words, or when the next word is not a pronoun (ده ل محمد stays). By svmovo

## v1.11.0
Teens written as words (ثمانية عشر، تسعة عشر، all 11 to 19, also with و before and colloquial spellings) become the colloquial form (تمنتاشر، تسعتاشر). Odd spaces (non-breaking, invisible marks) are treated as normal spaces, which also fixes missed joins like جايب لي. بالنسبة لي becomes بالنسبالي. By svmovo
Also in v1.11.0: ما + verb + ش is joined as م (ما عملتش -> معملتش; short hollow verbs with damma/kasra get the vowel letter: ما رُحتش -> مروحتش, ما جِبتش -> مجيبتش). First person present با/بأ + verb loses the alif (باقول، بأحس، باحب -> بقول، بحس، بحب), except common nouns/names and words like باستمرار. By svmovo

## v1.12.0
Hold a number key (about 0.35 s or more): the audio plays at double speed while the key is held, and goes back to normal speed when released. A quick press does what the key did before (1/2/4 channel keys, other digits pause or resume). By svmovo

## v1.13.0
A feminine word ending in ة followed by a separate له or لها joins into one word: رايحة لها becomes رايحالها, رايحة له becomes رايحاله (the ة turns into ا and the pronoun keeps its ل). Definite nouns and common nouns stay as they are (الشنطة لها، الحاجة لها، شنطة لها). By svmovo

## v1.13.1
A word that already ends in ه does not take a separate pronoun any more: معاه لها stays معاه لها, عليه لها stays عليه لها (before, the ه doubled: معاهلها). رايحة لها still becomes رايحالها. By svmovo

## v1.14.0
Tag shortcuts: Alt+1 inserts [breath], Alt+2 [laugh], Alt+3 [other_vocalization] at the cursor in the current segment, with a space on each side (no double spaces). The same three small buttons sit in the top bar. Tanween: stripped everywhere except on common words normally written with it (شكرا، جدا، ايضا، اصلا، مثلا، فعلا، دايما، طبعا، غالبا، عموما، يوميا، خصوصا، اساسا), where the fathatan stays (جدًا). Other tashkeel is still removed. جايباها له becomes جايبهاله (participle + her + له). Maven markup like {name|رفاعي} is left untouched. ما كانش becomes مكنش (كان family: مكنتش، مكنوش، مكن عندي، مكنت). By svmovo

## v1.14.1
Fixes found by running the two Maven dumps through v1.14.0: بأول بأول stays بأول بأول and بأسلوب معين stays بأسلوب معين (the با/بأ rule was turning them into بول and بسلوب). A word that already ends in ل takes only one ل: فيوصل لهم becomes فيوصلهم, أعمل لهم becomes أعملهم. برضه and برضو both become بردو. By svmovo

## v1.15.0
The tag shortcuts are yours to set now. In the popup, the اختصارات التاجات section: click a box and press the combo you want for [breath], [laugh] or [other_vocalization]. The default stays Alt+1 / Alt+2 / Alt+3, the current key shows next to each tag button in the top bar, and a combo that clashes with another tag or with the audio keys is refused. A tag combo needs Alt, Ctrl or ⌘ with it. By svmovo
Also in v1.15.0: ما + أ + verb + ش drops the alef when it joins, so ما أروحهاش becomes مروحهاش and ما أعرفش becomes معرفش, the same family as مقولش and مسمعش. ما كانش still becomes مكنش. ميّة (with shadda) is water and becomes مياه; bare مية becomes ميت only next to a currency, ألف or في المية, so water written plainly (كوباية مية، مية الشرب) is left alone. By svmovo

## v1.16.0
Sameh's Dec 13 word pairs, first word becomes the second: هابقى -> هبقى, هاخرج -> هخرج, هانزل -> هنزل, هاعمل -> هعمل, هالبس -> هلبس, هاقعد -> هقعد, هاروح -> هروح, هاعرف -> هعرف (any ها + present verb, with nouns like هات، هانم، هادي، هايج، هاجر left alone), مباعرفش -> مبعرفش and مبافهمش -> مبفهمش (any مب + ا + verb + ش), قلت -> قولت, قلتي -> قولتي, رحت -> روحت, رحتي -> روحتي (with their endings), حوالي -> حواليا when no word follows it. By svmovo
Also in v1.16.0: two more alt shortcuts, آآ and امم, inserted like the tags. A delete shortcut (default Alt+6) removes one character before the cursor in the segment. All of them, the five insertions and the delete, sit in the same alt list in the popup and show their current key next to each button in the top bar. By svmovo

## v1.17.0
More of Sameh's pairs: بالبس -> بلبس, بابقى -> ببقى, شفتي -> شوفتي, شفت -> شوفت (with شفنا، شفتوا), هم -> هما when it stands alone. English words the machine writes in Arabic go back to English, with the article dropped: التيك توك -> TikTok، الكورس ده اونلاين -> course ده online، فيديو كول -> video call، سوشيال ميديا -> social media، plus about a hundred more (اللينك، الباسورد، الاكاونت، الميتينج، الديدلاين، الكلاينت، الفيدباك، الاوتفيت، الستايل، البراند، الدليفري، المينيو، اللوكيشن، الكويز، الميدتيرم، الاسايمنت، الاكتشوالي، الليترالي، الانيووي، الاوريجينال، الريكومنديشن...). By svmovo
Also in v1.17.0: copy (Alt+7) and paste (Alt+8) shortcuts in the same alt list, and a third audio channel: key 3 plays channel 2, and the play-all key now covers all three channels. By svmovo

## v1.17.1
مئة and مائة become مية, including behind ال / بال / وال: المئة -> المية، بالمئة -> بالميّة -> بالميّة becomes بالمية، وخمسين بالمئة -> خمسين بالمية. By svmovo

## v1.18.0
New popup: aurora glass (dark teal and violet, frosted cards, mint accent), with Activate as the main button. The paste box and the corrected-text box are gone; نسخ now copies the segment you are standing on straight from the page. By svmovo

## v1.19.0
Topics card in the popup: paste the topic block, press Insert, and it fills Maven's topic picker for you — it types each name, waits for the list, clicks the row whose snake_case key matches the official topic, and writes the description if a description box appears. It stops at the first topic it cannot match and tells you which one and why, and "نسخ فقط" copies the block to paste by hand. The نسخ button goes back to copying the corrected text of the segment you are on (not the raw segment), with no visible panel.

Add Topics: reads the whole unit transcript text from the page (text only, never audio), sends it to an OpenAI-compatible AI endpoint (Gemini by default; Groq, OpenRouter and OpenAI also work) and inserts three topics from the official 68 into Maven's picker itself, with the description where the page takes one. The API key, model and base URL live in the popup's AI settings, stored on the machine in browser storage. Without a key the paste box and Insert still work. By svmovo

## v1.19.1
Quiet look in Maven's own palette: dark navy page, slate-blue glass cards, white and pale-blue text, one cyan-blue accent on Activate, no colour washes or glows. One icon family across the popup, and the checked box is a normal tick again. Add Topics now clicks the picker row properly (real pointer events, Enter as a fallback) and confirms the topic landed before moving to the next one. Default model is gemini-3.5-flash-lite, and a 404 that names a replacement model puts that name in the model field for you. The copy button at the top of the popup is removed; the Alt+7 نسخ shortcut stays. By svmovo

## v1.19.2
One button, «نضّف التحذيرات»: it applies only real fixes — Extend back or Extend forward (picked by where the gap sits) and Merge on same-speaker splits closer than 2 seconds. It never presses Dismiss, Not speech or Submit, and it reports what it did and what it left alone. By svmovo
Two more word rules: ايفون / أيفون / إيفون become iPhone, and سامسونج / سامسونغ become Samsung, with the Arabic article dropped as usual. By svmovo

## v1.19.3
- Three word rules: ترند → trend, إنستجرام / أنستجرام / إنستقرام / أنستقرام → Instagram, and مجهزة لي → مجهزالي (also رايحة لي → رايحالي).
- Topics: 3 to 9, as many as the unit really supports, strongest first.
- Warnings cleanup rebuilt: it reads each warning's own row, uses only the buttons inside that row, picks the side from that row's text, skips a row whose side it cannot read, and checks the row changed before moving on. No Dismiss, no Not speech, no Trim, no Submit.
- New «Egyptian Arabic» button: fills only the Accent control in Speaker Metadata, reads it back, and says so if the option is not there. By svmovo

## v1.19.4
Cleanup rebuilt against the real Maven warnings: it matches the labels the page actually uses — Extend start, Extend end, Extend Forward, Extend Back, Merge — case-insensitively and only inside the warning's own row. The side comes from the row text («at the start» / «at the end», «starts right after» / «ends right before»). Same-speaker splits are merged only under 2 seconds, and any row saying «cuts mid-utterance» is skipped and reported. Dismiss, Not speech, Add Segment, Play and Submit are never clicked. By svmovo

## v1.19.5
Cleanup now matches Maven's real markup: it works inside each li.pw-flag row and clicks by data-action — extend-clip (with the data-side the row names), extend-forward, extend-back, and merge-gap for same-speaker splits under 2 seconds. It never clicks play-gap, play-edge, play-other, add-segment, dismiss-gap, dismiss-same-speaker, the toolbar merge, split, delete or submit, and it reports any row it leaves. By svmovo

## v1.19.6
The editor runs inside an about:srcdoc iframe, so the popup now drives the maintenance jobs in every frame: maint.js is injected into all frames including about:blank/srcdoc, and the popup runs the job in all frames at once and adds up what each one did. Cleanup and Accent therefore reach the real page. Merge rows are read from the live wording («only 1.22s before segment N (same speaker) — closer than 2s»), a row saying «cuts mid-utterance» is skipped, the Accent field is input[data-field="accent"] guarded by input[data-field="language"] = ar-EG in the same speaker row, and if the «Please wait, audio is loading…» banner is up the button says so instead of counting a partial list. Everything else from v1.19.5 stands: data-action matching inside li.pw-flag, merge-gap only under 2 seconds and never on «cuts mid-utterance», extend-clip by data-side, extend-forward/back from the row text, and the «e.g.» accent input. By svmovo

## v1.19.7
Parsers rebuilt on the live wording: merge rows are read from «only 1.56s before segment N (same speaker) — closer than 2s», gap rows from «… right after this segment has no segment» (Extend end) and «… right before this segment has no segment» (Extend start). Silence rows that only offer Trim are counted as «صفوف سكوت» and left alone, and chips with no buttons as «من غير أزرار». The loading guard stays: while the audio is still loading it says so and clicks nothing. By svmovo

## v1.19.8
- One maintenance module only: the duplicate copy inside panel.js is gone, so maint.js is what the popup runs. A version marker (PWT_MAINT_VERSION) is on the module so the build can be checked.
- The same-speaker merge prompt is answered: while a cleanup run is active, the page's own «These segments don't look like a clear split — merge anyway?» confirm returns yes; every other confirm is left alone and the original is restored when the run ends.
- Nothing else changes: extend-clip by data-side, extend-forward / extend-back from the row text, merge-gap only under 2 seconds and never on «cuts mid-utterance», and the same forbidden list. By svmovo

## v1.19.10
- Bulk PII from the search block: under the search results there is a name field and a button «علّم الكل PII — Name». It marks that word as a Name everywhere in the unit in one pass — whole word only (سامي is marked, سامية is not; a leading و or ف still counts), skipping anything already marked as a PII of another type and reporting how many it skipped. It says how many marks it made and in how many segments, and one «رجوع» undoes the whole pass.
- A read-only «قبل التسليم» card next to بحث: it lists every segment whose text is empty after trimming, every segment whose sentiment is still empty, and how many Latin-script words sit inside segments that are mostly Arabic. Each row jumps to its segment. It never changes or deletes a segment, and it never presses Submit. By svmovo
## v1.19.11
- The bar that used to sit at the top of the Maven page is gone completely. Nothing is drawn on the page any more except the letters card.
- The letters card is the floating window: press Show in the popup and it mounts on the Maven page and stays there after you close the popup. Drag it from any empty part, resize it from the corner, and it remembers its position and size. No header.
- Everything else lives in the popup that opens from the toolbar icon: channels, Fix All / Clean Up Warnings, search in the unit, replace, the pad setup, the before-submit check, topics and shortcuts.
- All controls and labels are English now. Only the content stays Arabic: the letters on the pad, the word chips and anything you type. By svmovo
## v1.19.13
- Clean Up Warnings now leaves each segment clean instead of only pressing the fix button: it extends first, then merges, then trims the segments it touched, and it reports every segment by number.
- Speech or silence is decided from the page's own analysis and, where it is missing, from the channel audio: the page keeps one WAV per channel in its <audio> element, and the extension reads just the window in question and compares its energy to the file's own noise floor. Nothing is played and nothing leaves the browser.
- A merge only happens when the gap really is silence; a stretch that holds speech is extended over first. A trim only removes a window the audio says is silence.
- Speaker metadata: the Egyptian Arabic button also answers «extra speaker present? = No» and fills Sex = Male/Female, but only from that speaker's own wording and only when nothing contradicts it; anything mixed or neutral is left alone and listed for you. Child, Synthetic and Pre-recorded are never touched.
- One undo puts every segment edge back the way it was. By svmovo
## v1.19.14
- Topics: three is a hard minimum and nine the maximum. Only names from the official list are used, exactly as listed, and none repeats. If fewer than three can be justified from the unit, nothing is added and the popup says why instead of padding with weak ones. By svmovo
## v1.19.15
- The floating letters card never scrolls now: it is sized to its content and the buttons wrap onto as many rows as they need, all of them always visible, with no fixed height and no clipped second row.
- Dragging works from the small dotted handle at the top right only. Pressing a letter never starts a drag.
- The frame is simple: a 1px border, tight padding, no shadow and no outer ring, as small as the buttons allow. Resize from the bottom-left corner; position and width are remembered. By svmovo
## v1.19.16
- The «Shortcuts as buttons» block is gone from the popup, with its explanation line. The Alt keys still work on the keyboard; the Tag shortcuts section is untouched. By svmovo
## v1.19.17
- The shortcut rows are in this order with these keys: [breath] Alt+1, [laugh] Alt+3, [other_vocalization] Alt+2, آآ Alt+Q, امم Alt+W, Delete a character Alt+`, Copy Alt+X, Paste Alt+C. Each row stays editable and keeps its reset arrow.
- A saved set that still matches the old defaults (1,2,3,4,5 and Alt+6/7/8) moves to the new keys once, so the change lands without touching anything he customised. By svmovo

## v1.19.18

Everything opens inside the Maven page now. A small arrow sits at the top right of the page; pressing it opens the whole extension panel over the page and pressing it again closes it, so there is no reason to go to the toolbar icon again. The arrow is always there, remembers how far down you dragged it, and the panel remembers its width and whether it was open. The toolbar popup still works and shows the same thing.

Inside the panel: Channels first, small and compact; Activate sits in the header row next to the name and only asks for the site permission; then Replace, Search, Review last replace, My edits, the floating cards, Fix All / Clean Up Warnings, Before you submit, Speaker metadata, Add topics, AI settings, the pad and the shortcuts.

Replace and the permanent rules match whole words only, with Arabic-aware boundaries: «دوة» replaces «دوة» and «الدوة» and «وبالدوة», and never «عمودية». «Replace inside words too» brings the old substring behaviour back when you want it. Replace refuses to run on a one-character old value until you press it a second time, and it tells you exactly what it captured and how long it is. Fix All skips one-character rules unless you switch one on in My edits. Both run on segment text only, never on the topics box or any other field.

Review last replace lists every segment the last Replace or Fix All changed, with the changed words in context and the segment number. «Go to it» jumps to that segment, «Put this one back» restores one change on its own, and «Put everything back» restores the run while skipping any segment you edited since it ran and telling you how many it skipped.

My edits is a collapsible list of the saved permanent rules, collapsed by default with a count on the header: edit a rule in place, delete one, and one-character rules are marked and sorted first.

The mic is its own small round bubble on the page, separate from the letters card: press once to start listening, press again to stop, and the words land at the caret of the segment you were in, with the caret captured before the bubble takes the focus. It uses Chrome's own speech recognition with lang ar-EG, streams the words as you speak, keeps the recognizer warm between presses, and shows a cloud mark because Arabic has no on-device pack in Chrome, so Chrome's speech service does the work. Chrome asks for the microphone once for the site and remembers it. The page's audio is never touched: the recognizer only ever hears the microphone.

Auto correction is gone: nothing changes your text without a button press any more. The permanent rules run when you press Fix All or Replace.

Not speech has its own shortcut in the Alt list, default Alt+E. It presses «Not speech» on the red row of the segment you are in and nothing else: no red row on that segment, no press. Not speech cannot be undone the way a trim can, which is why it only ever touches the row of the segment you are standing on.

By svmovo

## v1.19.19

My edits carries a Show button on the collapsed card instead of a small chevron: press Show and every saved rule appears with its edit and delete controls, press Hide and it folds away again. Still collapsed by default, still with the count next to the name. By svmovo

## v1.19.20

Clean Up and Speaker metadata stop telling you to reload a page that is already fresh. Before running, the extension checks that the cleanup code is present and callable in the frame; if it is missing it puts it there itself and runs, and if it truly cannot reach the page it says so and points at Activate. A slow run is no longer cut off after twelve seconds either: it waits for the real answer and tells you if part of it is still going. By svmovo

The mic bubble carries a small AR / EN chip. Press it to switch the recognizer between ar-EG and en-US, remembered for next time and starting in Arabic. Switching in the middle of a dictation keeps what it already heard and carries on in the new language, so one dictation can hold both. Chrome's recognizer takes one language per session and the Web Speech API has no language detection, so the switch is explicit. By svmovo

## v1.19.21

Review last replace is gone, the card and its code: he does not want it. The whole-run Undo stays in the Replace card, and it still skips any segment you edited since the run and tells you how many it skipped. By svmovo

## v1.19.22

The letters card lays out wide: two buttons per column, filling across, so six letters read as three columns of two and the card is wider than it is tall. Still content-sized, still no scrolling, the grip at the top right is still the only place to drag it from.

Replace, Fix All and Search now share the maintenance path's self-heal: they check that their code is present and callable in the frame, inject it themselves if it is not, and only then run. The «press Activate» message now appears only when injection genuinely fails, and it names the file and the error it hit.

Alt+E is no longer Not speech. It is the red-row fix: on the focused segment's red row it presses extend end, extend start, trim end or trim start, whichever that row offers, with the cleanup's precedence when several apply, and it says which action it found when the row offers none of them. It never presses Not speech.

Speaker metadata now attempts every speaker row, reads the real id from data-key (then data-idx, then the name cell) instead of guessing from a missing attribute, and reports one line per speaker with the evidence, for example «channel-0.speaker-1: accent set, sex female (رايحة، يا أستاذة)» or «channel-1.speaker-1: accent set, sex left alone, neutral wording (feminine 1, masculine 0)». Nothing is skipped silently, including a value that was already set, and it never guesses when the wording is neutral. By svmovo

## v1.19.23

Replace and Fix All write through the page's own editing pipeline (execCommand insertText) instead of only setting the value, so the page keeps the change instead of putting its old text back, and the result line now says how many segments the page reverted if it does.

Clean Up no longer extends a segment that has no text, and when a row does not name the time range it would cover, the extension works the range out from the segment times and checks the channel audio there before extending, so it does not extend into silence. After the run it lists how many error and warning rows are still there, with the actions each one offers, so nothing is left silently.

Alt+A is now «Not speech / fix the row»: on a red error row it presses Not speech and never extends; on a yellow warning row it presses extend end, extend start, trim end or trim start, whichever that row offers, and says which action it found when it offers none. It is still rebindable and resettable.

Add Topics never refuses a short list any more: one or two justified topics go in instead of nothing.

Two word pairs are saved as his own editable rules: قلي becomes قولي, and ثلاثة becomes تلاتة. They show in My edits like any other rule and he can change or delete them.

Tag shortcuts gain two empty slots: type your own word and press your own key, and that word drops into the segment at the cursor.

The arrow at the top right of the Maven page no longer slides left when the panel opens: it stays in the corner, on top of the panel. By svmovo

## v1.19.24

The arrow now closes the panel it opened. The cause was stacking: the panel was drawn after the arrow and covered it, so the same corner was no longer pressable once the panel was open. The arrow sits above the panel now, stays pinned in the top right corner, and shows a cross while the panel is open.

An old copy of the page scripts left over from a previous version could keep drawing its own arrow with the old behaviour in a tab that was already open. Both the arrow and the floating card now remove any previous copy of themselves before drawing, so only one of each exists. By svmovo

## v1.19.25

Replace in the unit works on his live page now. The panel stopped asking the page for a function by name: it finds the segment's editable box in the frame that owns it, focuses it, puts the text in through the page's own editing pipeline and then through the value setter, and fires input and change, which is what a controlled editor watches. After the page re-renders it reads every box back, so a page that keeps its old text is counted and said out loud instead of being reported as a success. If there is no editable box anywhere, the panel line names exactly what it looked for and what the frame held, instead of a generic failure.

The two checkboxes under Replace are gone. Every replace is one standalone word, never inside another word, and the pair is saved in My edits every time, so Fix All applies it to the next unit as well. By svmovo

## v1.19.26

Replace no longer looks for a text box. The panel finds the element that holds each segment's text, clicks it the way a person does to put the page into its own edit mode, and writes into whatever becomes editable: the element itself if the click makes it editable, a contenteditable that appears on the click, a role=textbox, a field created on demand, or a field inside a shadow root. A double click is tried when one click does nothing. It never writes into an element that does not hold exactly that segment's old text, and it reads the text back afterwards.

The panel line now always names the shape of the thing it wrote into - tag, class list and whether it is contenteditable - and when it finds nothing it prints the counts (segment rows, text holders, textareas, inputs, contenteditables) and the nearest elements it did see, so a screenshot says exactly what the page looks like. By svmovo

## v1.19.27

The editor is inside an about:srcdoc iframe, so the panel now works there directly. It finds the frame that owns #pw-segments, reads every segment row's textarea[data-field="text"] by its data-idx, and writes through the page's own API: the value goes in through the prototype setter and an input event is fired, which is what Maven's delegated handler listens for (handleSegmentInput -> commit -> STATE_UPDATE). change is fired too. It then reads the same boxes back after Maven's 400ms commit debounce, so a value the page puts back is reported as put back, not as a success. fix.js, bridge.js and maint.js are now injected into srcdoc frames directly (match_about_blank plus match_origin_as_fallback).

Long runs keep the applet awake: a USER_ACTIVITY message is posted to the parent every 20 seconds while Replace or Fix All is working, because Maven's idle timer only counts the applet's own activity. If Maven shows its «Edits are not saving…» banner, the panel line says so instead of claiming the change landed.

The click-into-edit-mode path stays as the fallback for a page shape that has no #pw-segments. By svmovo

## v1.19.28

Replace and Fix All work on the live unit now. The cause of every failure since v1.19.25 was that the injected page function called a helper that only exists in the panel: chrome.scripting carries the function itself and nothing around it, so every frame threw «pwtShape is not defined» before it read a single segment, and both buttons died in their own error handler. The helper is declared inside each injected function now, and every injected function in the file was checked the same way, so nothing outside it is referenced.

Two smaller things in the same build: Maven keeps a hidden copy of its «Edits are not saving…» banner in the page, so only a banner the user can actually see counts as a failed write; and when nothing is found the panel says how many times it looked, because the editor iframe can arrive a couple of seconds after the page.

Topics: three is the floor now. When the AI returns one or two, the panel asks it once more for one close topic from the 68 that is not already chosen, and if it still returns nothing it takes the official name the unit's own words point at most and fills the description with the unit's own sentences, quoted. By svmovo

## v1.19.29

The topics set can never repeat a name. After the third topic is added the whole set is deduped by the official name, exactly as written; if the model's extra topic collides with one already chosen, it is asked again with the chosen names listed as forbidden; and if it still collides, the next unused official name from the 68 is taken and its description written from the unit's own sentences. A set of fewer than three is never inserted. By svmovo

## v1.19.30

The topics set can never repeat a name: after the third topic is added the whole set is deduped by the official name exactly as written, a colliding extra is asked again with the chosen names listed as forbidden, and if it still collides the next unused official name is taken and described from the unit's own sentences. Fewer than three is never inserted.

Speaker metadata now decides Sex for every speaker instead of leaving it to you. Its own words decide when they point one way (first-person verb forms, gendered adjectives and self-descriptions). When they are neutral or mixed it takes the best pick in this order: more feminine than masculine cues, then a gendered word in the speaker's own label, then the rest of the unit's speakers, and last a plain pick. Anything that did not come from the speaker's own words is marked uncertain, listed up front in the panel line and named with its reason in the per-speaker report. By svmovo

## v1.19.31

Two rules were matching inside longer words and are fixed.

حوالي becomes حواليا only when it is the whole word: «اللي حواليه» stays as it is, and so do حواليها and حواليي. «حوالي الساعة» still stays because a word follows it.

The detached pronoun (له، لها، لي) is joined only to a verb that takes it: هقول لك becomes هقولك, قالوا لي becomes قالولي, أحط لها becomes أحطلها, رايح له becomes رايحله. Anything that is not a verb stays as written, so «يشفع له» is no longer turned into «يشفعله», and neither is a name or a noun followed by له.

Tanween is kept on أبدًا and تمامًا as well now, like شكرًا وجدًا وأيضًا وأصلًا. By svmovo
