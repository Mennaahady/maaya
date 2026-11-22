import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mashya/main.dart';

void main() {
  testWidgets('welcome lets people continue without an account', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(const MyApp());

    expect(find.text('Welcome to Mashya'), findsOneWidget);
    expect(find.text('Continue without an account'), findsOneWidget);
  });

  testWidgets('mobile navigation opens Ask and Share from the home feed', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(const MyApp());
    await tester.tap(find.text('Continue without an account'));
    await tester.pumpAndSettle();
    expect(find.text('No published experiences yet'), findsOneWidget);

    await tester.tap(find.text('Ask'));
    await tester.pumpAndSettle();
    expect(find.text('Ask Mashya'), findsOneWidget);
    expect(find.text('AI isn’t connected yet'), findsOneWidget);

    await tester.tap(find.text('Share'));
    await tester.pumpAndSettle();
    expect(find.text('Share what happened'), findsOneWidget);
  });

  testWidgets('language switch updates the welcome screen and direction', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(const MyApp());
    await tester.tap(find.text('العربية'));
    await tester.pumpAndSettle();

    expect(find.text('أهلًا بيك'), findsOneWidget);
    expect(Directionality.of(tester.element(find.text('أهلًا بيك'))), TextDirection.rtl);
  });
}
