from services.interview.nodes.generate_follow_up import (
    generate_follow_up_node
)


def main():

    state = {
        "current_question": "Explain the architecture of GoTogether.",

        "candidate_answer": """
        GoTogether uses React on the frontend and Node.js with Express
        on the backend. MongoDB is used for storing users and rides.
        Socket.IO handles real-time communication between users.
        """,

        "technical_accuracy": 9.0,
        "clarity_score": 9.0,

        "feedback": (
            "The candidate accurately described the MERN-based stack "
            "and Socket.IO for real-time communication."
        ),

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

    result = generate_follow_up_node(state)

    print("\nRESULT:")
    print(result)


if __name__ == "__main__":
    main()