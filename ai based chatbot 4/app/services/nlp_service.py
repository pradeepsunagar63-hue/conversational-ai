import re
from typing import Dict, Any, List
from app.utils.helpers import sanitize_input

class NLPService:
    """
    Modular Natural Language Processing Service.
    Handles text normalization, intent classification, topic extraction, and contextual analytics.
    """
    
    INTENT_PATTERNS = {
        "greeting": [
            r'^(hi|hello|hey|greetings|good morning|good afternoon|good evening|howdy)\b'
        ],
        "farewell": [
            r'^(bye|goodbye|see ya|farewell|exit|quit|catch you later)\b'
        ],
        "coding_question": [
            r'\b(code|function|debug|error|syntax|python|flask|javascript|html|css|bug|fix|script|class|variable|api|method|import|install|pip|exception|traceback|endpoint)\b'
        ],
        "technical_question": [
            r'\b(architecture|framework|database|nlp|rag|llm|transformer|gemini|sql|aws|spark|pipeline|data engineering|tokenization|embeddings|vector|model|train|inference)\b'
        ],
        "question": [
            r'^(what|how|why|where|when|who|which|can you|explain|describe|tell me|is it)\b',
            r'\?$'
        ]
    }

    TOPIC_KEYWORDS = {
        "Python": [r'\bpython\b', r'\bpip\b', r'\bpy\b', r'\bpytest\b'],
        "Flask": [r'\bflask\b', r'\bblueprint\b', r'\bgunicorn\b', r'\bwerkzeug\b'],
        "NLP": [r'\bnlp\b', r'\bnatural language\b', r'\btokenization\b', r'\bembeddings\b', r'\bletters\b', r'\bparser\b', r'\bstemming\b', r'\blemmatization\b'],
        "Machine Learning": [r'\bmachine learning\b', r'\bml\b', r'\bdeep learning\b', r'\bneural network\b', r'\bmodel\b', r'\btraining\b'],
        "Data Engineering": [r'\bdata engineering\b', r'\bspark\b', r'\bhadoop\b', r'\betl\b', r'\bdata pipeline\b', r'\bpartitioning\b'],
        "LLM": [r'\bllm\b', r'\blarge language model\b', r'\bgpt\b', r'\bllama\b', r'\bprompt\b', r'\bgenerative ai\b'],
        "RAG": [r'\brag\b', r'\bretrieval augmented\b', r'\bvector store\b', r'\bchroma\b', r'\bpinecone\b', r'\bfaiss\b'],
        "Gemini": [r'\bgemini\b', r'\bgoogle ai\b', r'\bgenai\b'],
        "SQL": [r'\bsql\b', r'\bpostgres\b', r'\bmysql\b', r'\bdatabase\b', r'\bqueries\b', r'\bselect\b'],
        "AWS": [r'\baws\b', r'\bs3\b', r'\bec2\b', r'\blambda\b', r'\bcloud\b'],
        "JavaScript": [r'\bjavascript\b', r'\bjs\b', r'\bnode\b', r'\basync\b', r'\bfetch\b', r'\bdom\b']
    }

    @classmethod
    def process_text(cls, text: str) -> Dict[str, Any]:
        """
        Executes NLP preprocessing pipeline on raw user text.
        Returns normalized text, classified intent, detected topics, and text statistics.
        """
        normalized = sanitize_input(text)
        lower_text = normalized.lower()
        
        intent = cls._detect_intent(lower_text)
        topics = cls._extract_topics(lower_text)
        words = normalized.split() if normalized else []

        return {
            "normalized_text": normalized,
            "intent": intent,
            "topics": topics,
            "char_count": len(normalized),
            "word_count": len(words)
        }

    @classmethod
    def _detect_intent(cls, text: str) -> str:
        """Classifies intent using hierarchical regex rule matching."""
        if not text:
            return "unknown"

        # Check coding question first
        for pattern in cls.INTENT_PATTERNS["coding_question"]:
            if re.search(pattern, text):
                return "coding_question"

        # Check technical question
        for pattern in cls.INTENT_PATTERNS["technical_question"]:
            if re.search(pattern, text):
                return "technical_question"

        # Check greetings
        for pattern in cls.INTENT_PATTERNS["greeting"]:
            if re.search(pattern, text):
                return "greeting"

        # Check farewell
        for pattern in cls.INTENT_PATTERNS["farewell"]:
            if re.search(pattern, text):
                return "farewell"

        # Check general question
        for pattern in cls.INTENT_PATTERNS["question"]:
            if re.search(pattern, text):
                return "question"

        return "general_information"

    @classmethod
    def _extract_topics(cls, text: str) -> List[str]:
        """Extracts relevant technical topics based on keyword patterns."""
        detected = []
        for topic, patterns in cls.TOPIC_KEYWORDS.items():
            for pattern in patterns:
                if re.search(pattern, text):
                    detected.append(topic)
                    break
        return detected
