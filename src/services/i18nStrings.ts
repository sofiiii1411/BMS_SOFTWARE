import { DetectedLang } from './languageDetect';

export const GREETING_BY_LANG: Record<DetectedLang, string> = {
  en: 'Hello! Welcome to BMS SENTINELAI-X. How can I help you today?',
  ta: 'வணக்கம்! BMS SENTINELAI-X-க்கு வரவேற்கிறோம். நான் உங்களுக்கு எப்படி உதவ முடியும்?',
  hi: 'नमस्ते! BMS SENTINELAI-X में आपका स्वागत है। मैं आज आपकी कैसे मदद कर सकता हूँ?',
  tanglish: 'Vanakkam! BMS SENTINELAI-X-ku welcome. Ungaluku enna help venum?',
  hinglish: 'Namaste! BMS SENTINELAI-X mein aapka swagat hai. Aaj main aapki kya madad kar sakta hoon?',
};

export const THANKS_BY_LANG: Record<DetectedLang, string> = {
  en: "You're very welcome! Let me know if there's anything else I can help you with in BMS SENTINELAI-X.",
  ta: 'மிகவும் நன்றி! வேறு ஏதேனும் உதவி வேண்டுமா?',
  hi: 'आपका स्वागत है! क्या मैं आपकी कोई और मदद कर सकता हूँ?',
  tanglish: 'Romba nandri! Vera edhachum help venumna sollunga!',
  hinglish: 'Bahut dhanyavad! Koi aur madad chahiye toh zaroor bataiye!',
};

export const BYE_BY_LANG: Record<DetectedLang, string> = {
  en: "Goodbye! Have a wonderful day. I'm here anytime you need help with BMS SENTINELAI-X.",
  ta: 'பாய்! நல்ல நாளாக அமையட்டும். எப்போது வேண்டுமானாலும் கேட்கலாம்.',
  hi: 'अलविदा! आपका दिन शुभ हो। कभी भी मदद चाहिए तो पूछिए।',
  tanglish: 'Bye! Nalla naalaga amaiyattum. Eppo venumnaalum kelunga!',
  hinglish: 'Alvida! Aapka din shubh ho. Kabhi bhi madad chahiye toh poochiye!',
};

export const UNRELATED_BY_LANG: Record<DetectedLang, string> = {
  en: "I'm designed to assist with BMS SENTINELAI-X building management information. I cannot provide assistance with unrelated topics.",
  ta: 'நான் BMS SENTINELAI-X கட்டிட மேலாண்மை தகவல்களுக்கு மட்டுமே உதவ வடிவமைக்கப்பட்டுள்ளேன்.',
  hi: 'मैं केवल BMS SENTINELAI-X भवन प्रबंधन जानकारी में सहायता के लिए बना हूँ।',
  tanglish: 'Naan BMS SENTINELAI-X building management info-ku mattum dhaan help pannuven.',
  hinglish: 'Main sirf BMS SENTINELAI-X building management info mein madad kar sakta hoon.',
};

export const PRICING_HEADER_BY_LANG: Record<DetectedLang, string> = {
  en: 'Room Booking Pricing (INR)',
  ta: 'அறை முன்பதிவு விலை (INR)',
  hi: 'कमरे की बुकिंग कीमत (INR)',
  tanglish: 'Room Booking Price (INR)',
  hinglish: 'Room Booking Kiraya (INR)',
};

export const REFUSAL_BY_LANG: Record<DetectedLang, string> = {
  en: 'Sorry, you do not have permission to access this information.',
  ta: 'மன்னிக்கவும், இந்தத் தகவலை அணுக உங்களுக்கு அனுமதி இல்லை.',
  hi: 'क्षमा करें, आपको इस जानकारी तक पहुँचने की अनुमति नहीं है।',
  tanglish: 'Sorry, indha info paakka ungaluku permission illai.',
  hinglish: 'Maaf kijiye, aapko yeh jaankari dekhne ki permission nahi hai.',
};
