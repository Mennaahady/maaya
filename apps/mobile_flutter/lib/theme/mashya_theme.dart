import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

abstract final class MashyaColors {
  static const cream = Color(0xFFFEF9EF);
  static const ink = Color(0xFF371144);
  static const plum = Color(0xFF782679);
  static const coral = Color(0xFFF36C51);
  static const orange = Color(0xFFFD9C5F);
  static const sun = Color(0xFFFDC763);
  static const coralDeep = Color(0xFFB94029);
  static const lilac = Color(0xFFF1E2F1);
  static const warm = Color(0xFFFDEBDD);
  static const white = Color(0xFFFFFFFF);
  static const hair = Color(0xFFEADCC9);
  static const muted = Color(0xFF6B4A72);
}

abstract final class MashyaTheme {
  static ThemeData get light {
    final base = ThemeData.light(useMaterial3: true);
    return base.copyWith(
      scaffoldBackgroundColor: MashyaColors.cream,
      colorScheme: ColorScheme.fromSeed(
        seedColor: MashyaColors.plum,
        primary: MashyaColors.plum,
        secondary: MashyaColors.coral,
        surface: MashyaColors.white,
      ),
      textTheme: base.textTheme
          .apply(
            fontFamily: GoogleFonts.cairo().fontFamily,
            bodyColor: MashyaColors.ink,
            displayColor: MashyaColors.ink,
          )
          .copyWith(
            displayLarge: base.textTheme.displayLarge?.copyWith(
              fontFamily: GoogleFonts.balooBhaijaan2().fontFamily,
            ),
            displayMedium: base.textTheme.displayMedium?.copyWith(
              fontFamily: GoogleFonts.balooBhaijaan2().fontFamily,
            ),
            displaySmall: base.textTheme.displaySmall?.copyWith(
              fontFamily: GoogleFonts.balooBhaijaan2().fontFamily,
            ),
            headlineLarge: base.textTheme.headlineLarge?.copyWith(
              fontFamily: GoogleFonts.balooBhaijaan2().fontFamily,
            ),
            headlineMedium: base.textTheme.headlineMedium?.copyWith(
              fontFamily: GoogleFonts.balooBhaijaan2().fontFamily,
            ),
            headlineSmall: base.textTheme.headlineSmall?.copyWith(
              fontFamily: GoogleFonts.balooBhaijaan2().fontFamily,
            ),
          ),
      appBarTheme: const AppBarTheme(
        backgroundColor: MashyaColors.cream,
        foregroundColor: MashyaColors.ink,
      ),
    );
  }

  /// Reserved for attributed human pull-quotes.
  static TextStyle quoteStyle({double? fontSize}) => TextStyle(
    fontFamily: GoogleFonts.arefRuqaa().fontFamily,
    fontSize: fontSize,
    color: MashyaColors.ink,
  );
}
