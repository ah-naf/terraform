provider "aws" {
    region = "ap-southeast-1"
}

resource "aws_iam_role" "lambda_role" {
    name = "lambda_role"

    assume_role_policy = jsonencode({
        Version = "2012-10-17"
        Statement = [
            {
                Action = "sts:AssumeRole"
                Effect = "Allow"
                Principal = {
                    Service = "lambda.amazonaws.com"
                }
            },
        ]
    })
}

resource "aws_iam_role_policy_attachment" "lambda_policy" {
    role       = aws_iam_role.lambda_role.name
    policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_lambda_function" "my_lambda" {
    function_name = "my_lambda_function"
    role = aws_iam_role.lambda_role.arn
    handler = "index.handler"
    runtime = "nodejs20.x"
    filename = "${path.module}/function.zip"
    source_code_hash = filebase64sha256("${path.module}/function.zip")
}