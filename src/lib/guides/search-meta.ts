/**
 * The words people type into a search engine, for each public guide: its page title and the sentence under it.
 * The guide's own title stays as the app words it. A guide with no entry falls back to its own title.
 * Say only what the guide's steps cover.
 */
export const SEARCH_META: Record<string, { title: string; description: string }> = {
  'egypt-e-visa': { title: 'Egypt e-Visa: how to apply online', description: 'Egypt e-Visa for tourists and visitors: the steps to apply online before you travel.' },
  'help-numbers': { title: 'Egypt emergency numbers and helplines', description: 'Police, ambulance and other help numbers in Egypt for tourists, expats and residents.' },
  'customs-visitor-allowance': { title: 'Egypt customs allowance for tourists', description: 'What you can bring into Egypt as a visitor, and what customs may ask about at the airport.' },
  'customs-returning-resident': { title: 'Egypt customs for residents returning home', description: 'What a resident of Egypt can bring back through customs.' },
  'customs-restricted-items': { title: 'Egypt customs: prohibited and restricted items', description: 'Items you cannot bring into Egypt, or can only bring with approval.' },
  'customs-baggage-check': { title: 'Egypt airport customs: declaring your baggage', description: 'How baggage is declared, checked and cleared at Egyptian customs.' },
  'residence-permit-appointment': { title: 'Egypt residence permit appointment: how to book', description: 'Book an appointment for a residence permit in Egypt as a foreigner.' },
  'vehicle-first-licence': { title: 'Car licence in Egypt: license a vehicle for the first time', description: 'The steps and papers to license a car in Egypt for the first time.' },
  'residence-apply': { title: 'Egypt residence permit for foreigners: apply or renew', description: 'How to get or renew residency in Egypt: the steps for foreigners and expats.' },
  'degree-equivalence': { title: 'Degree equivalence in Egypt for a foreign degree', description: 'Get a degree from abroad recognised as equivalent in Egypt.' },
  'refugee-registration': { title: 'UNHCR registration in Egypt: refugees and asylum seekers', description: 'How to register with UNHCR in Egypt as an asylum seeker or refugee.' },
  'sudanese-unhcr-appointment': { title: 'UNHCR Egypt appointment online for Sudanese', description: 'Sudanese in Egypt: ask UNHCR for a first registration appointment online.' },
  'asylum-residence-permit': { title: 'Egypt residence permit for refugees and asylum seekers', description: 'Get or renew a residence permit in Egypt as a refugee or asylum seeker.' },
  'driving-licence-new': { title: 'Driving licence in Egypt for foreigners and residents', description: 'How to get a driving licence in Egypt: the steps and papers.' },
  'driving-licence-renew': { title: 'Renew a driving licence in Egypt', description: 'The steps and papers to renew a driving licence in Egypt.' },
  'tourist-stay-extension': { title: 'Egypt visa extension: stay longer as a tourist', description: 'How to extend your stay in Egypt as a visitor with tourist residence.' },
  'residence-types': { title: 'Egypt residency requirements: types of residence', description: 'The kinds of residence in Egypt for foreigners, and who can get each one.' },
  'foreigner-work-permit': { title: 'Egypt work permit for foreigners', description: 'Work permit for foreign staff in Egypt: the steps, papers and fees.' },
  'mobile-line-new': { title: 'SIM card in Egypt for foreigners (WE)', description: 'How to get a WE mobile line or SIM card in Egypt.' },
  'home-internet-new': { title: 'Home internet in Egypt: get a WE connection', description: 'How to get home internet from WE in Egypt.' },
  'property-registration': { title: 'Register property you bought in Egypt', description: 'Final registration of a property you bought in Egypt: the steps.' },
  'tax-card': { title: 'Egypt tax card: tax registration', description: 'How to get a tax card in Egypt.' },
  'travel-cash-limits': { title: 'Egypt cash limit for travellers', description: 'How much cash you can carry into or out of Egypt.' },
  'electricity-new-connection': { title: 'New electricity connection for a home in Egypt', description: 'How to apply for a new electricity connection for a home in Egypt.' },
  'international-driving-permit': { title: 'International driving permit from Egypt', description: 'Get an international driving permit in Egypt to drive abroad.' },
  'bank-account-open': { title: 'Opening a bank account in Egypt: what banks ask for', description: 'What a bank in Egypt asks for to open an account.' },
  'electricity-bill': { title: 'Pay an electricity bill in Egypt', description: 'Pay the electricity bill or recharge a prepaid meter card in Egypt.' },
  'new-job-insurance': { title: 'Social insurance papers for a new job in Egypt', description: 'The social insurance papers to have when you start a new job in Egypt.' },
  'domestic-violence-help': { title: 'Domestic violence help in Egypt: numbers and steps', description: 'Violence at home in Egypt: emergency numbers and where to get help.' },
  'harassment-help': { title: 'Sexual harassment in Egypt: how to report it', description: 'What counts as sexual harassment in Egypt, and how to report it.' },
  'phone-registration': { title: 'Egypt phone registration for a phone from abroad', description: 'Register a phone brought from abroad in Egypt and pay its fees.' },
};
