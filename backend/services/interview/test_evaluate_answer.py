from services.interview.nodes.evaluate_answer import evaluate_answer_node


def main():

    state = {
        "current_question": "Explain the architecture of GoTogether.",

        "candidate_answer": """
        GoTogether uses React on the frontend and Node.js with Express
        on the backend. MongoDB is used for storing users and rides.
        Socket.IO handles real-time communication between users.
        """,

        "context": {
            "projects": [
                {
                    "name": "GoTogether",
                    "technologies": [
                        "React.js",
                        "Node.js",
                        "MongoDB",
                        "Socket.IO"
                    ]
                }
            ]
        }
    }

    result = evaluate_answer_node(state)

    print("\nRESULT:")
    print(result)


if __name__ == "__main__":
    main()