import os
import requests
import json
from dotenv import load_dotenv

load_dotenv()

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:1b")


def query_ollama(prompt: str, stream: bool = False) -> str:
    """
    Send a prompt to the Ollama API and return the response text.
    """
    url = f"{OLLAMA_BASE_URL}/api/generate"
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False
    }
    try:
        response = requests.post(url, json=payload, timeout=180)
        response.raise_for_status()
        data = response.json()
        return data.get("response", "").strip()
    except requests.exceptions.ConnectionError:
        return "❌ Ollama is not running. Please start Ollama with: `ollama serve`"
    except requests.exceptions.Timeout:
        return "❌ Ollama request timed out. The model may be loading, please try again."
    except Exception as e:
        return f"❌ AI Error: {str(e)}"


def build_workout_prompt(profile: dict) -> str:
    return f"""You are an AI Fitness Trainer.

Generate a personalized weekly workout plan.

USER DATA:
{json.dumps(profile, indent=2)}

RULES:
- Plan must match user's goal ({profile.get('goal', 'general fitness')})
- Consider experience level ({profile.get('experience', 'beginner')})
- Include 5–6 workout days max
- Include rest days
- Avoid unsafe or extreme exercises

OUTPUT FORMAT (STRICT):

Workout Plan:
Day 1:
- Exercise 1 – sets x reps
- Exercise 2 – sets x reps

Day 2: ...
(Rest day if needed)

Guidelines:
- Warm-up recommendation
- Cool-down/stretching tips
"""


def build_diet_prompt(profile: dict) -> str:
    return f"""You are a fitness nutrition assistant.

Generate a simple diet recommendation.

USER DATA:
{json.dumps(profile, indent=2)}

RULES:
- Suggest realistic meals
- No extreme dieting
- Include calorie awareness
- Match goal ({profile.get('goal', 'general fitness')})

OUTPUT FORMAT:

Diet Plan:
Breakfast: ...
Lunch: ...
Dinner: ...
Snacks: ...

Tips:
- Hydration
- Protein intake
- Avoid unhealthy habits
"""


def build_chat_prompt(profile: dict, question: str) -> str:
    return f"""You are a helpful AI fitness coach.

USER DATA:
{json.dumps(profile, indent=2)}

USER QUESTION:
{question}

RULES:
- Answer clearly and practically
- Keep response under 150 words
- Personalize using user data
- Avoid generic answers
- No dangerous advice

Answer:"""


def build_progress_prompt(profile: dict, progress_data: dict) -> str:
    return f"""You are an AI fitness progress analyzer.

USER DATA:
{json.dumps(profile, indent=2)}

PROGRESS DATA:
{json.dumps(progress_data, indent=2)}

Analyze progress and give feedback.

RULES:
- Identify improvements or issues
- Give 2–3 actionable suggestions
- Keep tone motivating
- Avoid negativity

OUTPUT FORMAT:

Progress Analysis:
- Observation 1
- Observation 2

Suggestions:
- Suggestion 1
- Suggestion 2
"""


def build_recommendations_prompt(profile: dict, progress_data: dict) -> str:
    return f"""You are an AI fitness advisor.

Based on user activity and consistency, give smart recommendations.

DATA:
User Profile: {json.dumps(profile, indent=2)}
Progress Data: {json.dumps(progress_data, indent=2)}

RULES:
- Detect patterns (inactive, improving, plateau)
- Give practical advice
- Keep short and actionable

OUTPUT:

Recommendations:
- ...
- ...
"""


def build_safety_prompt(message: str) -> str:
    return f"""You are a safety-focused fitness AI.

The user mentioned: "{message}"

If the user mentions injury, pain, or medical issue:

RULES:
- Avoid giving risky exercise advice
- Suggest rest or light activity
- Recommend consulting a professional if needed
- Keep response safe and responsible

Provide a safe, caring response:"""
