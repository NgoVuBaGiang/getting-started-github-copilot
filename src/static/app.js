document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        // Build participants list HTML with delete buttons
        let participantsHtml = "";
        if (details.participants && details.participants.length) {
          participantsHtml = `
            <div class="participants">
              <strong>Participants (${details.participants.length}):</strong>
              <ul class="participants-list">
                ${details.participants.map(p => `
                  <li class="participant-item" data-activity="${encodeURIComponent(name)}" data-email="${encodeURIComponent(p)}">
                    <span class="participant-email">${p}</span>
                    <button class="participant-delete" title="Remove participant" aria-label="Remove participant">&times;</button>
                  </li>
                `).join("")}
              </ul>
            </div>
          `;
        } else {
          participantsHtml = `<p class="no-participants">No participants yet</p>`;
        }

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p class="activity-desc">${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          ${participantsHtml}
        `;

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      
        // Attach delete handlers after appending so elements exist in the DOM
        const deleteButtons = activityCard.querySelectorAll('.participant-delete');
        deleteButtons.forEach((btn) => {
          btn.addEventListener('click', async (e) => {
            // prevent any bubbling (not strictly necessary here)
            e.stopPropagation();

            const listItem = btn.closest('.participant-item');
            const activity = decodeURIComponent(listItem.getAttribute('data-activity'));
            const email = decodeURIComponent(listItem.getAttribute('data-email'));

            if (!confirm(`Remove ${email} from ${activity}?`)) return;

            try {
              const res = await fetch(`/activities/${encodeURIComponent(activity)}/participants?email=${encodeURIComponent(email)}`, {
                method: 'DELETE',
              });

              if (res.ok) {
                        // Refresh the activities list so UI reflects server state
                        await fetchActivities();
              } else {
                const payload = await res.json().catch(() => ({}));
                alert(payload.detail || 'Failed to remove participant');
              }
            } catch (err) {
              console.error('Error removing participant:', err);
              alert('Network error removing participant');
            }
          });
        });
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        // Refresh activities so the participant lists update
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
