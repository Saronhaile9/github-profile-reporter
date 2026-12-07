
 // GitHub Profile Reporter


// 1. Custom error when GitHub user is not found

class GitHubUserNotFoundError extends Error {
    constructor(username) {
        super(`GitHub user not found: ${username}`);
        this.name = "GitHubUserNotFoundError";
    }
}


// 2. Function to check GitHub response

function handleResponse(response, username) {

    const limit = response.headers.get("x-ratelimit-remaining");

    // Check the API request limit
    if (
    (response.status === 403 || response.status === 429) &&
    limit === "0"
    ) {
        const error = new Error("GitHub rate limit reached. Try again later.");
        error.name = "RateLimitError";
        throw error;
    }

    // Check if user was not found
    if (response.status === 404) {
        throw new GitHubUserNotFoundError(username);
    }

    // Check for other request errors
    if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
    }
}


// 3. GitHub Reporter class

class GitHubReporter {

    constructor(username) {
        this.username = username;
    }

    // Get GitHub profile and repositories

    async getReport() {

        const userProfile = `https://api.github.com/users/${this.username}`;

        const userRepos = `https://api.github.com/users/${this.username}/repos?per_page=10&sort=updated`;

        const requestHeaders = {
            "User-Agent": "GitHub-Profile-Reporter",
            "Accept": "application/vnd.github+json"
        };

        // Request profile and repository data together
        const [profileResult, reposResult] = await Promise.all([
            fetch(userProfile, { headers: requestHeaders }),
            fetch(userRepos, { headers: requestHeaders })
        ]);

        // Check the responses
        handleResponse(profileResult, this.username);
        handleResponse(reposResult, this.username);

        // Get the actual data
        const profileInfo = await profileResult.json();
        const reposInfo = await reposResult.json();


        // 4. Select the information needed from repositories

        const repoList = reposInfo.map(function(item) {
            return {
                name: item.name,
                language: item.language || "No language listed",
                stars: item.stargazers_count || 0
            };
        });


        // 5. Find the total number of stars

        const starsTotal = repoList.reduce(function(sum, item) {
            return sum + item.stars;
        }, 0);


        // 6. Find the repository with the highest stars

        const topRepo = repoList.reduce(function(previous, current) {

            if (previous === null || current.stars > previous.stars) {
                return current;
            }

            return previous;

        }, null);


        // 7. Store all information in a report object

        const userReport = {
            username: profileInfo.login,
            name: profileInfo.name || profileInfo.login || this.username,
            bio: profileInfo.bio || "No bio provided",
            followers: profileInfo.followers,
            publicRepos: profileInfo.public_repos,

            repositories: repoList,
            repositoriesReturned: repoList.length,
            totalStars: starsTotal,

            mostStarred: topRepo ? topRepo.name : "None"
        };

        return userReport;
    }


    // 8. Format the report in a readable format

    formatReport(report) {

        let reportText = "";

        reportText += "\n============================================\n";
        reportText += "             GITHUB USER REPORT\n";
        reportText += "============================================\n\n";

        reportText += `Username: ${report.username}\n`;
        reportText += `Name: ${report.name}\n`;
        reportText += `Bio: ${report.bio}\n`;
        reportText += `Followers: ${report.followers}\n`;
        reportText += `Total public repositories: ${report.publicRepos}\n`;
        reportText += `Repositories displayed: ${report.repositoriesReturned}\n`;

        reportText += "\nREPOSITORY DETAILS\n";
        reportText += "--------------------------------------------\n";

        // Go through each repository and display it
        report.repositories.forEach(function(item, position) {

            reportText += `${position + 1}. ${item.name} | `;
            reportText += `${item.language} | `;
            reportText += `${item.stars} stars\n`;

        });

        reportText += "\n--------------------------------------------\n";

        reportText += `Total stars: ${report.totalStars}\n`;
        reportText += `Top repository: ${report.mostStarred}\n`;

        return reportText;
    }
}


// 9. Function to run a report and handle errors

async function startReport(profile) {

    try {

        const result = await profile.getReport();

        console.log(profile.formatReport(result));

    } catch (error) {

        if (error instanceof GitHubUserNotFoundError) {
            console.log(error.message);
        }

        else if (error.name === "RateLimitError") {
            console.log("GitHub rate limit reached. Try again later.");
        }

        else if (error instanceof TypeError) {
            console.log("Could not reach GitHub. Check your connection.");
        }

        else {
            console.log("An error occurred while creating the report.");
        }

    } finally {

        console.log("Report attempt finished.\n");

    }
}


// 10. Create two GitHub profile objects

const firstProfile = new GitHubReporter("saronhaile9");

const secondProfile = new GitHubReporter("YiduDa-Ham");


// 11. Run the reports

async function runProgram() {

    console.log("Welcome to GitHub Profile Reporter!\n");

    await startReport(firstProfile);

    await startReport(secondProfile);

}


// Start the program

runProgram();
