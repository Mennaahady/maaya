import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'features/guidance/remote_poa.dart';
import 'l10n/mashya_copy.dart';
import 'theme/mashya_theme.dart';

void main() => runApp(const MyApp());

class MyApp extends StatefulWidget {
  const MyApp({super.key});
  @override
  State<MyApp> createState() => _MyAppState();
}

class _MyAppState extends State<MyApp> {
  String _language = 'en';
  bool _entered = false;
  void _setLanguage(String value) => setState(() => _language = value);
  @override
  Widget build(BuildContext context) {
    final copy = MashyaCopy(_language);
    return MaterialApp(
      title: 'Mashya',
      debugShowCheckedModeBanner: false,
      theme: MashyaTheme.light,
      home: Directionality(
        textDirection: copy.direction,
        child: _entered
            ? MashyaShell(
                copy: copy,
                onLanguage: _setLanguage,
                language: _language,
              )
            : WelcomeScreen(
                copy: copy,
                language: _language,
                onLanguage: _setLanguage,
                onContinue: () => setState(() => _entered = true),
              ),
      ),
    );
  }
}

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({
    super.key,
    required this.copy,
    required this.language,
    required this.onLanguage,
    required this.onContinue,
  });
  final MashyaCopy copy;
  final String language;
  final ValueChanged<String> onLanguage;
  final VoidCallback onContinue;

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(24, 24, 24, 22),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Image.asset('assets/mashya-lockup.webp', width: 236),
                const SizedBox(height: 22),
                Text(
                  copy.text('welcome.subtitle'),
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w800,
                    fontSize: 22,
                    height: 1.25,
                  ),
                ),
                const SizedBox(height: 18),
                _WelcomeValue(
                  text: copy.text('welcome.value1'),
                  marker: MashyaColors.plum,
                ),
                const SizedBox(height: 8),
                _WelcomeValue(
                  text: copy.text('welcome.value2'),
                  marker: MashyaColors.coral,
                ),
                const SizedBox(height: 8),
                _WelcomeValue(text: copy.text('welcome.value3'), ai: true),
                const SizedBox(height: 20),
                _PrimaryButton(
                  label: copy.text('welcome.start'),
                  onPressed: onContinue,
                ),
                const SizedBox(height: 14),
                InkWell(
                  onTap: onContinue,
                  borderRadius: BorderRadius.circular(12),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      vertical: 5,
                      horizontal: 10,
                    ),
                    child: Text(
                      copy.text('welcome.continue'),
                      style: const TextStyle(
                        color: MashyaColors.ink,
                        decoration: TextDecoration.underline,
                        decorationColor: MashyaColors.plum,
                        fontWeight: FontWeight.w700,
                        fontSize: 13,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 9),
                Text(
                  copy.text('disclosure'),
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: MashyaColors.muted,
                    fontSize: 11,
                  ),
                ),
                const SizedBox(height: 12),
                TextButton(
                  onPressed: () => onLanguage(language == 'en' ? 'ar' : 'en'),
                  child: Text(copy.text('welcome.language')),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class MashyaShell extends StatefulWidget {
  const MashyaShell({
    super.key,
    required this.copy,
    required this.onLanguage,
    required this.language,
  });
  final MashyaCopy copy;
  final ValueChanged<String> onLanguage;
  final String language;
  @override
  State<MashyaShell> createState() => _MashyaShellState();
}

class _MashyaShellState extends State<MashyaShell> {
  int _index = 0;
  bool _showProcedure = false;
  void _openProcedure() => setState(() {
    _showProcedure = true;
    _index = 0;
  });
  void _navigate(int index) => setState(() {
    _index = index;
    _showProcedure = false;
  });
  @override
  Widget build(BuildContext context) {
    final c = widget.copy;
    final Widget screen = _showProcedure
        ? ProcedureScreen(
            copy: c,
            onBack: () => setState(() => _showProcedure = false),
          )
        : switch (_index) {
            0 => HomeScreen(
              copy: c,
              onProcedure: _openProcedure,
              onTab: _navigate,
            ),
            1 => AskScreen(copy: c, onProcedure: _openProcedure),
            2 => ShareReviewScreen(copy: c),
            3 => JourneysScreen(copy: c, onProcedure: _openProcedure),
            _ => ProfileScreen(
              copy: c,
              language: widget.language,
              onLanguage: widget.onLanguage,
            ),
          };
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: screen,
          ),
        ),
      ),
      bottomNavigationBar: _showProcedure
          ? null
          : MashyaNav(copy: c, index: _index, onSelect: _navigate),
    );
  }
}

class MashyaNav extends StatelessWidget {
  const MashyaNav({
    super.key,
    required this.copy,
    required this.index,
    required this.onSelect,
  });
  final MashyaCopy copy;
  final int index;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    final labels = [
      copy.text('nav.home'),
      copy.text('nav.ask'),
      copy.text('nav.share'),
      copy.text('nav.journeys'),
      copy.text('nav.profile'),
    ];
    final icons = [
      Icons.local_cafe_outlined,
      Icons.chat_bubble_outline_rounded,
      Icons.add_rounded,
      Icons.menu_book_outlined,
      Icons.person_outline_rounded,
    ];
    return SafeArea(
      top: false,
      child: Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: MashyaColors.hair, width: 1.5)),
        ),
        padding: const EdgeInsets.fromLTRB(6, 8, 6, 8),
        child: Row(
          children: List.generate(5, (i) {
            final selected = index == i;
            return Expanded(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => onSelect(i),
                child: Semantics(
                  button: true,
                  selected: selected,
                  label: labels[i],
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (i == 2)
                        Container(
                          width: 46,
                          height: 46,
                          margin: const EdgeInsets.only(top: -22),
                          decoration: BoxDecoration(
                            color: MashyaColors.coralDeep,
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 4),
                          ),
                          child: Icon(icons[i], color: Colors.white, size: 22),
                        )
                      else
                        Icon(
                          icons[i],
                          color: selected
                              ? MashyaColors.plum
                              : MashyaColors.muted,
                          size: 22,
                        ),
                      const SizedBox(height: 2),
                      Text(
                        labels[i],
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: selected
                              ? MashyaColors.plum
                              : MashyaColors.muted,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          }),
        ),
      ),
    );
  }
}

class HomeScreen extends StatelessWidget {
  const HomeScreen({
    super.key,
    required this.copy,
    required this.onProcedure,
    required this.onTab,
  });
  final MashyaCopy copy;
  final VoidCallback onProcedure;
  final ValueChanged<int> onTab;

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.fromLTRB(18, 13, 18, 22),
    children: [
      Row(
        children: [
          Image.asset('assets/mashya-mark.webp', width: 34, height: 34),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              copy.text('home.title'),
              style: Theme.of(context).textTheme.titleLarge
                  ?.copyWith(fontWeight: FontWeight.w800),
            ),
          ),
          const CircleAvatar(
            radius: 17,
            backgroundColor: MashyaColors.lilac,
            child: Icon(
              Icons.person_outline_rounded,
              color: MashyaColors.plum,
              size: 20,
            ),
          ),
        ],
      ),
      const SizedBox(height: 5),
      Text(
        copy.text('home.subtitle'),
        style: const TextStyle(color: MashyaColors.muted, fontSize: 12),
      ),
      const SizedBox(height: 16),
      _AskBar(label: copy.text('home.search'), onTap: () => onTab(1)),
      const SizedBox(height: 19),
      Text(
        copy.text('home.continue'),
        style: Theme.of(context).textTheme.titleMedium
            ?.copyWith(fontWeight: FontWeight.w800),
      ),
      const SizedBox(height: 8),
      _JourneyContinueCard(copy: copy, onTap: onProcedure),
      const SizedBox(height: 19),
      Row(
        children: [
          Expanded(
            child: Text(
              copy.text('home.community'),
              style: Theme.of(context).textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w800),
            ),
          ),
          _Tag(label: copy.text('home.realPeople'), color: MashyaColors.lilac),
        ],
      ),
      const SizedBox(height: 2),
      Text(
        copy.text('home.communitySubtitle'),
        style: const TextStyle(color: MashyaColors.muted, fontSize: 12),
      ),
      const SizedBox(height: 9),
      _EmptyPeopleCard(copy: copy, onShare: () => onTab(2)),
    ],
  );
}

class _AskBar extends StatelessWidget {
  const _AskBar({required this.label, required this.onTap});
  final String label;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Material(
    color: Colors.white,
    borderRadius: BorderRadius.circular(999),
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(999),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
        decoration: BoxDecoration(
          border: Border.all(color: MashyaColors.hair, width: 1.5),
          borderRadius: BorderRadius.circular(999),
        ),
        child: Row(
          children: [
            const _AiSignature(),
            const SizedBox(width: 9),
            Expanded(
              child: Text(
                label,
                style: const TextStyle(color: MashyaColors.muted, fontSize: 13),
              ),
            ),
            const Icon(
              Icons.mic_none_rounded,
              color: MashyaColors.muted,
              size: 19,
            ),
          ],
        ),
      ),
    ),
  );
}

class _JourneyContinueCard extends StatelessWidget {
  const _JourneyContinueCard({required this.copy, required this.onTap});
  final MashyaCopy copy;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(18),
    child: Container(
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: MashyaColors.warm,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            copy.text('journeys.title'),
            style: const TextStyle(
              color: MashyaColors.muted,
              fontSize: 11,
              fontWeight: FontWeight.w700,
            ),
          ),
          Text(
            copy.text('home.journeyEmpty'),
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: const LinearProgressIndicator(
              value: 0,
              minHeight: 4,
              backgroundColor: MashyaColors.hair,
              color: MashyaColors.plum,
            ),
          ),
        ],
      ),
    ),
  );
}

class _EmptyPeopleCard extends StatelessWidget {
  const _EmptyPeopleCard({required this.copy, required this.onShare});
  final MashyaCopy copy;
  final VoidCallback onShare;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(
      color: Colors.white,
      border: Border.all(color: MashyaColors.hair, width: 1.5),
      borderRadius: BorderRadius.circular(22),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Icon(
              Icons.groups_2_outlined,
              color: MashyaColors.coralDeep,
              size: 19,
            ),
            const SizedBox(width: 7),
            Text(
              copy.text('home.emptyTitle'),
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          copy.text('home.emptyBody'),
          style: const TextStyle(color: MashyaColors.muted, fontSize: 12),
        ),
        const SizedBox(height: 9),
        OutlinedButton.icon(
          onPressed: onShare,
          icon: const Icon(Icons.add_rounded, size: 17),
          label: Text(copy.text('home.shareFirst')),
          style: OutlinedButton.styleFrom(
            foregroundColor: MashyaColors.ink,
            side: const BorderSide(color: MashyaColors.ink, width: 1.5),
            shape: const StadiumBorder(),
            padding: const EdgeInsets.symmetric(horizontal: 12),
            visualDensity: VisualDensity.compact,
            textStyle: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ],
    ),
  );
}

class AskScreen extends StatelessWidget {
  const AskScreen({super.key, required this.copy, required this.onProcedure});
  final MashyaCopy copy;
  final VoidCallback onProcedure;
  @override
  Widget build(BuildContext context) => _PageFrame(
    title: copy.text('ask.title'),
    eyebrow: 'ASK MASHYA',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: MashyaColors.lilac,
            borderRadius: const BorderRadiusDirectional.only(
              topStart: Radius.circular(6),
              topEnd: Radius.circular(22),
              bottomStart: Radius.circular(22),
              bottomEnd: Radius.circular(22),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const _AiSignature(),
                  const SizedBox(width: 8),
                  Text(
                    copy.text('ask.name'),
                    style: const TextStyle(
                      color: MashyaColors.plum,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const Spacer(),
                  _Tag(label: copy.text('ask.aiLabel'), color: Colors.white),
                ],
              ),
              const SizedBox(height: 16),
              Text(
                copy.text('ask.disconnectedTitle'),
                style: Theme.of(context).textTheme.titleLarge
                    ?.copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 6),
              Text(
                copy.text('ask.disconnectedBody'),
                style: const TextStyle(color: MashyaColors.muted),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        Text(
          copy.text('ask.tryInstead'),
          style: Theme.of(context).textTheme.titleMedium
              ?.copyWith(fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 10),
        _SourceCard(copy: copy, onTap: onProcedure),
        const SizedBox(height: 16),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            border: Border.all(color: MashyaColors.hair, width: 1.5),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                copy.text('ask.peopleHeading'),
                style: const TextStyle(
                  color: MashyaColors.coralDeep,
                  fontWeight: FontWeight.w900,
                  fontSize: 11,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                copy.text('ask.peopleEmpty'),
                style: const TextStyle(color: MashyaColors.muted, fontSize: 12),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Text(
          copy.text('ask.boundary'),
          style: const TextStyle(color: MashyaColors.muted, fontSize: 12),
        ),
      ],
    ),
  );
}

class ProcedureScreen extends StatelessWidget {
  const ProcedureScreen({super.key, required this.copy, required this.onBack});
  final MashyaCopy copy;
  final VoidCallback onBack;
  @override
  Widget build(BuildContext context) {
    final result = getRemotePoaGuidance(
      citizen: true,
      casesPoa: true,
    ) as SupportedRemotePoa;
    return _PageFrame(
      title: copy.text('procedure.title'),
      eyebrow: 'OFFICIAL GUIDANCE',
      back: onBack,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _Tag(
            label: copy.text('procedure.category'),
            color: MashyaColors.lilac,
          ),
          const SizedBox(height: 10),
          Text(
            copy.text('procedure.name'),
            style: Theme.of(context).textTheme.headlineSmall
                ?.copyWith(fontWeight: FontWeight.w800, height: 1.08),
          ),
          const SizedBox(height: 8),
          Text(
            copy.text('procedure.audience'),
            style: const TextStyle(color: MashyaColors.muted, fontSize: 13),
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              _MiniInfo(
                icon: Icons.verified_outlined,
                text: copy.text('procedure.sourced'),
              ),
              const SizedBox(width: 10),
              _MiniInfo(icon: Icons.update_rounded, text: '7 Nov 2026'),
            ],
          ),
          const SizedBox(height: 22),
          Text(
            copy.text('procedure.steps'),
            style: Theme.of(context).textTheme.titleLarge
                ?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 10),
          ...List.generate(
            result.steps.length,
            (i) => _StepRow(
              number: i + 1,
              text: copy.isArabic
                  ? copy.list('procedureSteps')[i]
                  : result.steps[i],
            ),
          ),
          if (copy.isArabic)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(
                copy.text('procedure.translationNotice'),
                style: const TextStyle(
                  color: MashyaColors.coralDeep,
                  fontSize: 12,
                ),
              ),
            ),
          const SizedBox(height: 18),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              border: Border.all(color: MashyaColors.plum, width: 2),
              borderRadius: BorderRadius.circular(18),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.menu_book_rounded,
                      color: MashyaColors.plum,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      copy.text('procedure.source'),
                      style: const TextStyle(
                        fontWeight: FontWeight.w900,
                        color: MashyaColors.plum,
                        letterSpacing: .6,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  result.source.title,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 5),
                Text(
                  '${copy.text('procedure.published')}: ${result.source.publishedDate}',
                ),
                Text(
                  '${copy.text('procedure.updated')}: ${result.source.checkedDate}',
                ),
                const SizedBox(height: 12),
                _PrimaryButton(
                  label: copy.text('procedure.openSource'),
                  icon: Icons.open_in_new_rounded,
                  compact: true,
                  onPressed: () => launchUrl(
                    Uri.parse(result.source.url),
                    mode: LaunchMode.externalApplication,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Text(
            copy.text('procedure.boundary'),
            style: const TextStyle(color: MashyaColors.muted, fontSize: 12),
          ),
        ],
      ),
    );
  }
}

class ShareReviewScreen extends StatefulWidget {
  const ShareReviewScreen({super.key, required this.copy});
  final MashyaCopy copy;
  @override
  State<ShareReviewScreen> createState() => _ShareReviewScreenState();
}

class _ShareReviewScreenState extends State<ShareReviewScreen> {
  bool _showName = false;

  @override
  Widget build(BuildContext context) {
    final c = widget.copy;
    return _PageFrame(
      title: c.text('share.prompt'),
      eyebrow: 'YOUR STORY',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(13),
            decoration: const BoxDecoration(
              color: MashyaColors.lilac,
              borderRadius: BorderRadiusDirectional.only(
                topStart: Radius.circular(6),
                topEnd: Radius.circular(20),
                bottomStart: Radius.circular(20),
                bottomEnd: Radius.circular(20),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const _AiSignature(),
                    const SizedBox(width: 8),
                    Text(
                      c.text('ask.name'),
                      style: const TextStyle(
                        color: MashyaColors.plum,
                        fontWeight: FontWeight.w900,
                        fontSize: 12,
                      ),
                    ),
                    const Spacer(),
                    _Tag(label: c.text('ask.aiLabel'), color: Colors.white),
                  ],
                ),
                const SizedBox(height: 7),
                Text(
                  c.text('share.aiUnavailable'),
                  style: const TextStyle(fontSize: 12.5, height: 1.5),
                ),
              ],
            ),
          ),
          const SizedBox(height: 9),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 9),
            decoration: BoxDecoration(
              color: Colors.white,
              border: Border.all(color: MashyaColors.hair, width: 1.5),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    c.text('share.pastEmpty'),
                    style: const TextStyle(
                      color: MashyaColors.muted,
                      fontSize: 11.5,
                    ),
                  ),
                ),
                const Icon(
                  Icons.arrow_forward_rounded,
                  color: MashyaColors.muted,
                  size: 17,
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          CustomPaint(
            painter: _DashedBorderPainter(color: MashyaColors.plum),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                children: [
                  Row(
                    children: [
                      const Icon(
                        Icons.check_rounded,
                        color: MashyaColors.plum,
                        size: 18,
                      ),
                      const SizedBox(width: 7),
                      Expanded(
                        child: Text(
                          c.text('share.draftHeading'),
                          style: const TextStyle(
                            color: MashyaColors.plum,
                            fontWeight: FontWeight.w900,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 7),
                  _DraftField(label: c.text('share.goal')),
                  _DraftField(label: c.text('share.whereWhen')),
                  _DraftField(label: c.text('share.what')),
                  _DraftField(label: c.text('share.outcome')),
                  _DraftField(label: c.text('share.advice'), last: true),
                  const SizedBox(height: 4),
                  Align(
                    alignment: AlignmentDirectional.centerStart,
                    child: _Tag(
                      label: c.text('share.extra'),
                      color: MashyaColors.warm,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 9),
          Container(
            padding: const EdgeInsetsDirectional.only(
              start: 13,
              end: 6,
              top: 4,
              bottom: 4,
            ),
            decoration: BoxDecoration(
              color: MashyaColors.warm,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    c.text('share.privacy'),
                    style: const TextStyle(fontSize: 12),
                  ),
                ),
                Switch(
                  value: _showName,
                  activeColor: MashyaColors.plum,
                  onChanged: (value) => setState(() => _showName = value),
                ),
              ],
            ),
          ),
          const SizedBox(height: 7),
          Text(
            c.text('share.notPublished'),
            textAlign: TextAlign.center,
            style: const TextStyle(color: MashyaColors.muted, fontSize: 11),
          ),
          const SizedBox(height: 9),
          Row(
            children: [
              Expanded(
                child: SizedBox(
                  height: 44,
                  child: FilledButton(
                    onPressed: () => _showDemoNotice(context, c),
                    style: FilledButton.styleFrom(
                      backgroundColor: MashyaColors.coralDeep,
                      foregroundColor: Colors.white,
                      shape: const StadiumBorder(),
                    ),
                    child: Text(c.text('share.publish')),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: SizedBox(
                  height: 44,
                  child: OutlinedButton(
                    onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text(c.text('ask.disconnectedTitle'))),
                    ),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: MashyaColors.ink,
                      side: const BorderSide(
                        color: MashyaColors.ink,
                        width: 1.5,
                      ),
                      shape: const StadiumBorder(),
                    ),
                    child: Text(c.text('share.keepTalking')),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  void _showDemoNotice(BuildContext context, MashyaCopy copy) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(22, 8, 22, 28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              copy.text('review.title'),
              style: Theme.of(context).textTheme.titleLarge
                  ?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            Text(copy.text('review.demoBody')),
            const SizedBox(height: 18),
            _PrimaryButton(
              label: copy.text('review.gotIt'),
              onPressed: () => Navigator.pop(context),
            ),
          ],
        ),
      ),
    );
  }
}

class _DraftField extends StatelessWidget {
  const _DraftField({required this.label, this.last = false});
  final String label;
  final bool last;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(vertical: 3),
    decoration: BoxDecoration(
      border: last
          ? null
          : const Border(bottom: BorderSide(color: MashyaColors.hair)),
    ),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        SizedBox(
          width: 82,
          child: Text(
            label,
            style: const TextStyle(
              color: MashyaColors.coralDeep,
              fontWeight: FontWeight.w900,
              fontSize: 10,
            ),
          ),
        ),
        const Expanded(
          child: TextField(
            maxLines: 1,
            style: TextStyle(fontSize: 11.5),
            decoration: InputDecoration(
              isDense: true,
              hintText: '—',
              border: InputBorder.none,
              contentPadding: EdgeInsets.symmetric(vertical: 5),
            ),
          ),
        ),
        const Icon(Icons.edit_outlined, size: 14, color: MashyaColors.muted),
      ],
    ),
  );
}

class _DashedBorderPainter extends CustomPainter {
  const _DashedBorderPainter({required this.color});
  final Color color;
  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..addRRect(
        RRect.fromRectAndRadius(Offset.zero & size, const Radius.circular(20)),
      );
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2;
    for (final metric in path.computeMetrics()) {
      var distance = 0.0;
      while (distance < metric.length) {
        final end = (distance + 5).clamp(0.0, metric.length);
        canvas.drawPath(metric.extractPath(distance, end), paint);
        distance += 9;
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DashedBorderPainter oldDelegate) =>
      oldDelegate.color != color;
}

class JourneysScreen extends StatelessWidget {
  const JourneysScreen({
    super.key,
    required this.copy,
    required this.onProcedure,
  });
  final MashyaCopy copy;
  final VoidCallback onProcedure;
  @override
  Widget build(BuildContext context) => _PageFrame(
    title: copy.text('journeys.title'),
    eyebrow: 'YOUR CHECKLISTS',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: MashyaColors.ink,
            borderRadius: BorderRadius.circular(24),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(
                Icons.route_rounded,
                color: MashyaColors.sun,
                size: 30,
              ),
              const SizedBox(height: 10),
              Text(
                copy.text('journeys.emptyTitle'),
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                copy.text('journeys.emptyBody'),
                style: const TextStyle(color: Colors.white70),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        _SourceCard(copy: copy, onTap: onProcedure),
      ],
    ),
  );
}

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({
    super.key,
    required this.copy,
    required this.language,
    required this.onLanguage,
  });
  final MashyaCopy copy;
  final String language;
  final ValueChanged<String> onLanguage;
  @override
  Widget build(BuildContext context) => _PageFrame(
    title: copy.text('profile.title'),
    eyebrow: 'YOUR SPACE',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: MashyaColors.lilac,
            borderRadius: BorderRadius.circular(22),
          ),
          child: Row(
            children: [
              const CircleAvatar(
                backgroundColor: MashyaColors.plum,
                child: Icon(Icons.person_outline_rounded, color: Colors.white),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  copy.text('profile.optional'),
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Text(
          copy.text('settings.language'),
          style: Theme.of(context).textTheme.titleMedium
              ?.copyWith(fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            _LanguagePill(
              active: language == 'en',
              label: 'English',
              onTap: () => onLanguage('en'),
            ),
            const SizedBox(width: 10),
            _LanguagePill(
              active: language == 'ar',
              label: 'العربية',
              onTap: () => onLanguage('ar'),
            ),
          ],
        ),
        const SizedBox(height: 22),
        Text(
          copy.text('disclosure'),
          style: const TextStyle(color: MashyaColors.muted, fontSize: 12),
        ),
      ],
    ),
  );
}

class _PageFrame extends StatelessWidget {
  const _PageFrame({
    required this.title,
    required this.eyebrow,
    required this.child,
    this.back,
  });
  final String title, eyebrow;
  final Widget child;
  final VoidCallback? back;
  @override
  Widget build(BuildContext context) => CustomScrollView(
    slivers: [
      SliverPadding(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 26),
        sliver: SliverList(
          delegate: SliverChildListDelegate([
            Row(
              children: [
                if (back != null)
                  _RoundIcon(icon: Icons.arrow_back_rounded, onTap: back!),
                if (back != null) const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    eyebrow,
                    style: const TextStyle(
                      letterSpacing: 1.2,
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                      color: MashyaColors.coralDeep,
                    ),
                  ),
                ),
                Image.asset(
                  'assets/mashya-lockup.webp',
                  width: 94,
                  height: 33,
                  fit: BoxFit.contain,
                ),
              ],
            ),
            const SizedBox(height: 14),
            Text(
              title,
              style: Theme.of(context).textTheme.headlineMedium
                  ?.copyWith(fontSize: 29, height: 1.05),
            ),
            const SizedBox(height: 20),
            child,
          ]),
        ),
      ),
    ],
  );
}

class _SourceCard extends StatelessWidget {
  const _SourceCard({required this.copy, required this.onTap});
  final MashyaCopy copy;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(18),
    child: Container(
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border.all(color: MashyaColors.plum, width: 2),
        borderRadius: BorderRadius.circular(18),
      ),
      child: Row(
        children: [
          Container(
            height: 42,
            width: 42,
            decoration: BoxDecoration(
              color: MashyaColors.lilac,
              borderRadius: BorderRadius.circular(13),
            ),
            child: const Icon(
              Icons.account_balance_outlined,
              color: MashyaColors.plum,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  copy.text('procedure.name'),
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 3),
                Text(
                  copy.text('procedure.sourced'),
                  style: const TextStyle(
                    color: MashyaColors.muted,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
          const Icon(Icons.chevron_right_rounded, color: MashyaColors.plum),
        ],
      ),
    ),
  );
}

class _StepRow extends StatelessWidget {
  const _StepRow({required this.number, required this.text});
  final int number;
  final String text;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 11),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          height: 30,
          width: 30,
          alignment: Alignment.center,
          decoration: const BoxDecoration(
            color: MashyaColors.plum,
            shape: BoxShape.circle,
          ),
          child: Text(
            '$number',
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w800,
            ),
          ),
        ),
        const SizedBox(width: 11),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(
              text,
              style: const TextStyle(fontSize: 14, height: 1.35),
            ),
          ),
        ),
      ],
    ),
  );
}

class _MiniInfo extends StatelessWidget {
  const _MiniInfo({required this.icon, required this.text});
  final IconData icon;
  final String text;
  @override
  Widget build(BuildContext context) => Expanded(
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        children: [
          Icon(icon, color: MashyaColors.plum, size: 17),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              text,
              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    ),
  );
}

class _WelcomeValue extends StatelessWidget {
  const _WelcomeValue({required this.text, this.marker, this.ai = false});
  final String text;
  final Color? marker;
  final bool ai;

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
    decoration: BoxDecoration(
      color: Colors.white,
      border: Border.all(color: MashyaColors.hair, width: 1.5),
      borderRadius: BorderRadius.circular(14),
    ),
    child: Row(
      children: [
        if (ai)
          const _AiSignature(size: 14)
        else
          Container(
            width: 12,
            height: 12,
            decoration: BoxDecoration(
              color: marker,
              borderRadius: BorderRadius.circular(3),
            ),
          ),
        const SizedBox(width: 10),
        Expanded(child: Text(text, style: const TextStyle(fontSize: 12))),
      ],
    ),
  );
}

class _AiSignature extends StatelessWidget {
  const _AiSignature({this.size = 14});
  final double size;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: size + 13,
    height: size + 3,
    child: Stack(
      clipBehavior: Clip.none,
      children: [
        Positioned(
          left: 0,
          bottom: 0,
          child: Container(
            width: size,
            height: size,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [MashyaColors.coral, MashyaColors.orange],
              ),
            ),
          ),
        ),
        Positioned(
          right: 8,
          top: 1,
          child: Transform.rotate(
            angle: .5,
            child: Container(
              width: 3,
              height: 6,
              decoration: BoxDecoration(
                color: MashyaColors.plum,
                borderRadius: BorderRadius.circular(4),
              ),
            ),
          ),
        ),
        Positioned(
          right: 2,
          top: -1,
          child: Transform.rotate(
            angle: .8,
            child: Container(
              width: 3,
              height: 7,
              decoration: BoxDecoration(
                color: MashyaColors.plum,
                borderRadius: BorderRadius.circular(4),
              ),
            ),
          ),
        ),
        Positioned(
          right: 0,
          top: 7,
          child: Transform.rotate(
            angle: 1.2,
            child: Container(
              width: 3,
              height: 6,
              decoration: BoxDecoration(
                color: MashyaColors.plum,
                borderRadius: BorderRadius.circular(4),
              ),
            ),
          ),
        ),
      ],
    ),
  );
}

class _LanguagePill extends StatelessWidget {
  const _LanguagePill({
    required this.active,
    required this.label,
    required this.onTap,
  });
  final bool active;
  final String label;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(30),
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
      decoration: BoxDecoration(
        color: active ? MashyaColors.ink : Colors.white,
        borderRadius: BorderRadius.circular(30),
        border: Border.all(
          color: active ? MashyaColors.ink : MashyaColors.hair,
        ),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: active ? Colors.white : MashyaColors.ink,
          fontWeight: FontWeight.w800,
          fontSize: 12,
        ),
      ),
    ),
  );
}

class _Tag extends StatelessWidget {
  const _Tag({required this.label, required this.color, this.dark = false});
  final String label;
  final Color color;
  final bool dark;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(30),
    ),
    child: Text(
      label,
      style: TextStyle(
        color: dark ? MashyaColors.ink : MashyaColors.plum,
        fontSize: 10,
        fontWeight: FontWeight.w900,
        letterSpacing: .5,
      ),
    ),
  );
}

class _RoundIcon extends StatelessWidget {
  const _RoundIcon({required this.icon, required this.onTap});
  final IconData icon;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(30),
    child: Container(
      height: 40,
      width: 40,
      decoration: BoxDecoration(
        color: Colors.white,
        shape: BoxShape.circle,
        border: Border.all(color: MashyaColors.hair),
      ),
      child: Icon(icon, color: MashyaColors.ink, size: 21),
    ),
  );
}

class _PrimaryButton extends StatelessWidget {
  const _PrimaryButton({
    required this.label,
    required this.onPressed,
    this.icon,
    this.compact = false,
  });
  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;
  final bool compact;
  @override
  Widget build(BuildContext context) => SizedBox(
    width: double.infinity,
    height: compact ? 44 : 54,
    child: FilledButton.icon(
      onPressed: onPressed,
      icon: Icon(icon ?? Icons.arrow_forward_rounded, size: 20),
      label: Text(
        label,
        style: TextStyle(
          fontWeight: FontWeight.w800,
          fontSize: compact ? 13 : 15,
        ),
      ),
      style: FilledButton.styleFrom(
        backgroundColor: MashyaColors.plum,
        foregroundColor: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(compact ? 13 : 17),
        ),
      ),
    ),
  );
}
