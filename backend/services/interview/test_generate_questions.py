from services.interview.nodes.generate_questions import generate_questions_node
from services.interview.context_builder import build_interview_context_brief


USER_ID = "858f9b25-22b2-4e2a-86f1-ab03d53ebf02"


def main():
    context = build_interview_context_brief(USER_ID)

    state = {
        "user_id": USER_ID,
        "session_id": "6bf53a26-6213-4c48-8aa2-07b148b565ec",
        "domains": [
            "Cloud Engineer",
            "Data Scientist"
        ],
        "context": context,
    }

    result = generate_questions_node(state)

    print("\nGENERATED QUESTIONS:\n")

    for question in result["question_plan"]["questions"]:
        print(f"{question['id']}: {question['question']}")
        print("-" * 60)


if __name__ == "__main__":
    main()