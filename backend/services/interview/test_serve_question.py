from services.interview.nodes.serve_question import serve_question_node


def main():

    state = {
        "question_plan": {
            "questions": [
                {
                    "id": "q_01",
                    "question": "Explain the architecture of GoTogether.",
                    "follow_ups": [],
                },
                {
                    "id": "q_02",
                    "question": "Why did you choose MongoDB?",
                    "follow_ups": [],
                },
            ]
        },

        "current_question_index": 1,
    }

    result = serve_question_node(state)

    print("\nRESULT:")
    print(result)


if __name__ == "__main__":
    main()