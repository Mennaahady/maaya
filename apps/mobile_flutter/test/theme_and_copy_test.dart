import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mashya/l10n/mashya_copy.dart';
import 'package:mashya/theme/mashya_theme.dart';

void main() {
  test('Ahwa palette uses the approved core colours', () {
    expect(MashyaColors.cream, const Color(0xFFFEF9EF));
    expect(MashyaColors.ink, const Color(0xFF371144));
    expect(MashyaColors.plum, const Color(0xFF782679));
    expect(MashyaColors.coral, const Color(0xFFF36C51));
    expect(MashyaTheme.light.scaffoldBackgroundColor, MashyaColors.cream);
  });

  test('copy selects English or Egyptian Arabic and direction', () {
    final english = MashyaCopy('en');
    final arabic = MashyaCopy('ar');
    expect(english.text('nav.home'), 'Home');
    expect(arabic.text('nav.home'), 'الرئيسية');
    expect(english.direction, TextDirection.ltr);
    expect(arabic.direction, TextDirection.rtl);
    expect(arabic.isArabic, isTrue);
    expect(english.isArabic, isFalse);
  });

  test('procedure steps preserve the sourced checklist in both languages', () {
    final english = MashyaCopy('en').list('procedureSteps');
    final arabic = MashyaCopy('ar').list('procedureSteps');
    expect(english, hasLength(4));
    expect(arabic, hasLength(4));
    expect(english.first, contains('Egypt Digital'));
    expect(english.last, contains('official service'));
    expect(MashyaCopy('ar').text('procedure.translationNotice'), contains('غير رسمية'));
    expect(MashyaCopy('en').list('missing'), isEmpty);
  });

  test('copy makes demo and missing source states clear', () {
    expect(MashyaCopy('en').text('share.demoBody'), contains('demo'));
    expect(MashyaCopy('en').text('home.emptyBody'), contains('sources'));
    expect(MashyaCopy('ar').text('disclosure'), contains('جهة حكومية'));
  });
}

